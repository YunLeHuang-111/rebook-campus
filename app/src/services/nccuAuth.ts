/**
 * 政大信箱驗證（4 號代寫，6 號可接手到 services/auth.ts）— 實作契約 AuthService。
 *
 * - beginVerification／resendCode：只接受政大信箱，呼叫 Supabase signInWithOtp 寄出 6 位數驗證碼。
 * - verifyCode：Supabase verifyOtp 驗證成功才算通過 → verificationStatus 'nccuVerified'。
 * - 示範身分（Wayne／Princess／Doris／Alex）仍可在首頁切換，方便課堂展示；切回自己的帳號即用 Supabase 登入狀態。
 * - 密碼（2026-12-04）：第一次用驗證碼登入後 setPassword（Supabase updateUser password，並在 user_metadata 記 has_password）；
 *   之後 signInWithPassword。改密碼前先用原密碼呼叫 signInWithPassword 確認（Supabase 本身不要求原密碼）。
 *   忘記密碼：用驗證碼登入，10 分鐘內可不輸入原密碼重設。密碼由 Supabase 以雜湊保存，這個網站不保存密碼。
 *
 * 誠實限制：
 * - Supabase 確實證明「使用者能收到該政大信箱的信」。商品、聊天存在本機瀏覽器（5 號 storage），
 *   登入政大帳號時由 app/cloudSync.ts 與 Supabase 資料表同步（權限見 supabase/shared-data.sql）；
 *   商業規則（例如上架費）仍在前端檢查。
 * - 錯誤次數上限在前端計算；Supabase 另有自己的寄信頻率與驗證嘗試限制。
 */
import type { SupabaseClient, User as SupabaseUser } from '@supabase/supabase-js';
import type { AuthService, Result, User, VerificationChallenge } from '../contracts';
import { OTP_TTL_SECONDS } from '../app/authConfig';
import { DISPLAY_NAME_MAX, MAX_ATTEMPTS, NCCU_EMAIL_DOMAIN, NEW_ACCOUNT_NAME, RESEND_SECONDS, clearCodeLogin, isVerificationEmail, markCodeLogin, passwordProblem, recentCodeLogin } from './authRules';
const CHALLENGES_KEY = 'rebook.nccu.challenges';
const USE_DEMO_KEY = 'rebook.nccu.useDemo';

const ok = <T,>(data: T): Result<T> => ({ ok: true, data });
const fail = <T,>(code: string, message: string): Result<T> => ({ ok: false, error: { code, message } });
const uid = () => `nccu-chal-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** 只用到的 Supabase auth 方法（測試可注入假物件） */
export type SupabaseAuthLike = Pick<SupabaseClient['auth'], 'signInWithOtp' | 'verifyOtp' | 'getSession' | 'updateUser' | 'signOut' | 'signInWithPassword'>;

type DemoAuth = AuthService;

function loadChallenges(): VerificationChallenge[] {
  try { return JSON.parse(localStorage.getItem(CHALLENGES_KEY) ?? '[]') as VerificationChallenge[]; } catch { return []; }
}
function saveChallenges(list: VerificationChallenge[]): boolean {
  try { localStorage.setItem(CHALLENGES_KEY, JSON.stringify(list.slice(-20))); return true; } catch { return false; }
}
function useDemo(): boolean {
  try { return localStorage.getItem(USE_DEMO_KEY) === '1'; } catch { return false; }
}
function setUseDemo(v: boolean): void {
  try { localStorage.setItem(USE_DEMO_KEY, v ? '1' : '0'); } catch { /* ignore */ }
}

/** Supabase 使用者 → 契約 User；信箱不是政大網域時不視為已驗證 */
export function toAppUser(u: SupabaseUser): User {
  const email = (u.email ?? '').toLowerCase();
  const name = typeof u.user_metadata?.display_name === 'string' ? u.user_metadata.display_name.trim() : '';
  return {
    id: u.id,
    displayName: name || NEW_ACCOUNT_NAME,
    email,
    verificationStatus: u.email_confirmed_at && isVerificationEmail(email) ? 'nccuVerified' : 'unverified',
  };
}

/** 依 Supabase 錯誤碼給中文以外的友善英文訊息（畫面為英文，與其他頁一致） */
function sendError<T>(e: { code?: string; message: string; status?: number }): Result<T> {
  const code = e.code ?? '';
  if (code === 'email_address_not_authorized') return fail('STORAGE_ERROR', 'Email sending is not set up yet (Supabase custom SMTP needed). Ask the project owner.');
  if (code.includes('rate_limit') || e.status === 429) return fail('RESEND_TOO_SOON', 'Too many emails sent. Please wait a minute and try again.');
  if (code === 'email_address_invalid' || code === 'validation_failed') return fail('VALIDATION_ERROR', 'Enter a valid NCCU email address.');
  if (code.startsWith('hook') || e.status === 403) return fail('VALIDATION_ERROR', `Only NCCU Google email (@${NCCU_EMAIL_DOMAIN}) can sign up.`);
  if (!e.status || /fetch|network/i.test(e.message)) return fail('STORAGE_ERROR', 'Could not reach the sign-in service. Check your internet connection, or the Supabase settings in .env.local.');
  return fail('STORAGE_ERROR', `Could not send the code: ${e.message}`);
}

export interface NccuAuthService extends AuthService {
  /** 目前 Supabase 登入的政大帳號（不論是否切到示範身分） */
  getNccuUser(): Promise<User | null>;
  signOutNccu(): Promise<void>;
}

export function createNccuAuthService(auth: SupabaseAuthLike, demo: DemoAuth): NccuAuthService {
  async function sessionUser(): Promise<User | null> {
    const { data, error } = await auth.getSession();
    return remember(!error && data.session?.user ? toAppUser(data.session.user) : null);
  }

  async function send(email: string): Promise<Result<VerificationChallenge>> {
    const { error } = await auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) return sendError(error);
    const t = Date.now();
    const list = loadChallenges();
    for (const c of list) if (c.email === email && c.status === 'pending') c.status = 'expired';
    const ch: VerificationChallenge = {
      id: uid(), userId: '', email,
      expiresAt: new Date(t + OTP_TTL_SECONDS * 1000).toISOString(),
      resendAfter: new Date(t + RESEND_SECONDS * 1000).toISOString(),
      attemptsRemaining: MAX_ATTEMPTS, status: 'pending',
    };
    list.push(ch);
    if (!saveChallenges(list)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
    return ok({ ...ch });
  }

  return {
    async getCurrentUser() {
      const real = await sessionUser();
      if (real && !useDemo()) return ok(real);
      return demo.getCurrentUser();
    },

    async selectDemoUser(userId) {
      const real = await sessionUser();
      if (real && real.id === userId) { setUseDemo(false); return ok(real); }
      const r = await demo.selectDemoUser(userId);
      if (r.ok) setUseDemo(true);
      return r;
    },

    async beginVerification(email) {
      const e = email.trim().toLowerCase();
      if (!isVerificationEmail(e)) return fail('VALIDATION_ERROR', `Use your NCCU Google email (@${NCCU_EMAIL_DOMAIN}).`);
      const previous = loadChallenges().filter((item) => item.email === e).at(-1);
      if (previous && previous.status !== 'completed') {
        const wait = Date.parse(previous.resendAfter) - Date.now();
        if (wait > 0) return fail('RESEND_TOO_SOON', `You can resend in ${Math.ceil(wait / 1000)} s.`);
      }
      return send(e);
    },

    async verifyCode(challengeId, code) {
      const list = loadChallenges();
      const ch = list.find((c) => c.id === challengeId);
      if (!ch) return fail('NOT_FOUND', 'This code request was not found. Send a new code.');
      if (ch.status === 'completed') return fail('CONFLICT', 'This code was already used.');
      if (ch.status === 'expired' || Date.parse(ch.expiresAt) <= Date.now()) {
        ch.status = 'expired'; saveChallenges(list);
        return fail('CODE_EXPIRED', 'This code has expired. Send a new code.');
      }
      if (ch.attemptsRemaining <= 0) return fail('CODE_INVALID', 'Too many wrong codes. Send a new code.');
      const token = code.trim();
      const wrong = () => {
        ch.attemptsRemaining -= 1;
        if (ch.attemptsRemaining <= 0) ch.status = 'expired';
        saveChallenges(list);
        return fail<User>('CODE_INVALID', ch.attemptsRemaining > 0 ? `Wrong code. ${ch.attemptsRemaining} tries left.` : 'Too many wrong codes. Send a new code.');
      };
      if (!/^\d{6}$/.test(token)) return wrong();
      const { data, error } = await auth.verifyOtp({ email: ch.email, token, type: 'email' });
      if (error || !data.user) {
        if (error?.status === 429) return fail('RESEND_TOO_SOON', 'Too many attempts. Please wait a minute.');
        // Supabase 對錯誤碼與過期碼回同一種錯誤（otp_expired）
        return wrong();
      }
      const user = toAppUser(data.user);
      if (user.verificationStatus !== 'nccuVerified') {
        await auth.signOut();
        return fail('FORBIDDEN', 'Only NCCU email accounts can be verified.');
      }
      ch.status = 'completed';
      ch.userId = user.id;
      saveChallenges(list);
      setUseDemo(false);
      remember(user);
      markCodeLogin(user.id);
      return ok(user);
    },

    async resendCode(challengeId) {
      const ch = loadChallenges().find((c) => c.id === challengeId);
      if (!ch) return fail('NOT_FOUND', 'This code request was not found.');
      if (ch.status === 'completed') return fail('CONFLICT', 'You are already verified.');
      const wait = Date.parse(ch.resendAfter) - Date.now();
      if (wait > 0) return fail('RESEND_TOO_SOON', `You can resend in ${Math.ceil(wait / 1000)} s.`);
      if (loadChallenges().filter((item) => item.email === ch.email).at(-1)?.id !== ch.id) {
        return fail('CODE_EXPIRED', 'This code request was replaced.');
      }
      return send(ch.email);
    },

    async updateDisplayName(displayName) {
      const real = await sessionUser();
      if (!real || useDemo()) {
        return demo.updateDisplayName ? demo.updateDisplayName(displayName) : fail('UNVERIFIED', 'Sign in first.');
      }
      const name = displayName.trim().replace(/\s+/g, ' ');
      if (!name) return fail('VALIDATION_ERROR', 'Enter your name.');
      if (Array.from(name).length > DISPLAY_NAME_MAX) return fail('VALIDATION_ERROR', `Name must be ${DISPLAY_NAME_MAX} characters or fewer.`);
      const { data, error } = await auth.updateUser({ data: { display_name: name } });
      if (error || !data.user) return fail('STORAGE_ERROR', error?.message ?? 'Could not save your name.');
      return ok(remember(toAppUser(data.user))!);
    },

    async signInWithPassword(email, password) {
      const e = email.trim().toLowerCase();
      if (!isVerificationEmail(e)) return fail('VALIDATION_ERROR', `Use your NCCU Google email (@${NCCU_EMAIL_DOMAIN}).`);
      if (!password) return fail('VALIDATION_ERROR', 'Enter your password.');
      const { data, error } = await auth.signInWithPassword({ email: e, password });
      if (error || !data.user) {
        if (error?.status === 429) return fail('RESEND_TOO_SOON', 'Too many attempts. Please wait a minute.');
        if (error && (!error.status || /fetch|network/i.test(error.message))) return fail('STORAGE_ERROR', 'Could not reach the sign-in service. Check your internet connection.');
        return fail('CODE_INVALID', 'Wrong email or password. First time here? Sign in with an email code.');
      }
      const user = toAppUser(data.user);
      if (user.verificationStatus !== 'nccuVerified') {
        await auth.signOut();
        return fail('FORBIDDEN', 'Only NCCU email accounts can be verified.');
      }
      setUseDemo(false);
      remember(user);
      return ok(user);
    },

    async getPasswordStatus() {
      const { data, error } = await auth.getSession();
      const u = !error ? data.session?.user : undefined;
      if (!u || useDemo()) return demo.getPasswordStatus ? demo.getPasswordStatus() : fail('UNVERIFIED', 'Sign in first.');
      const hasPassword = u.user_metadata?.has_password === true;
      return ok({ hasPassword, currentRequired: hasPassword && !recentCodeLogin(u.id) });
    },

    async setPassword(newPassword, currentPassword) {
      const { data: s, error: se } = await auth.getSession();
      const u = !se ? s.session?.user : undefined;
      if (!u || useDemo()) return demo.setPassword ? demo.setPassword(newPassword, currentPassword) : fail('UNVERIFIED', 'Sign in first.');
      const problem = passwordProblem(newPassword);
      if (problem) return fail('VALIDATION_ERROR', problem);
      if (u.user_metadata?.has_password === true && !recentCodeLogin(u.id)) {
        if (!currentPassword) return fail('VALIDATION_ERROR', 'Enter your current password.');
        const check = await auth.signInWithPassword({ email: u.email ?? '', password: currentPassword });
        if (check.error || !check.data.user) {
          return fail(check.error?.status === 429 ? 'RESEND_TOO_SOON' : 'CODE_INVALID', check.error?.status === 429 ? 'Too many attempts. Please wait a minute.' : 'Your current password is wrong.');
        }
      }
      const { data, error } = await auth.updateUser({ password: newPassword, data: { has_password: true } });
      if (error || !data.user) {
        const code = (error as { code?: string } | null)?.code ?? '';
        if (code === 'same_password') return fail('VALIDATION_ERROR', 'Choose a password different from your current one.');
        if (code === 'weak_password') return fail('VALIDATION_ERROR', 'This password is too weak. Try a longer one.');
        if (code === 'reauthentication_needed') return fail('UNVERIFIED', 'For safety, sign out and sign in with an email code, then set your password.');
        return fail('STORAGE_ERROR', `Could not save your password: ${error?.message ?? 'unknown error'}`);
      }
      clearCodeLogin(u.id);
      return ok(remember(toAppUser(data.user))!);
    },

    async getNccuUser() { return sessionUser(); },
    async signOutNccu() { await auth.signOut(); setUseDemo(false); },
  };
}

/** 本機見過的政大帳號名稱（同步查詢，給書卡／詳情的賣家名稱） */
const knownNames = new Map<string, string>();
function remember(u: User | null): User | null {
  if (u) knownNames.set(u.id, u.displayName);
  return u;
}
export function nccuNameOf(userId: string): string | undefined {
  return knownNames.get(userId);
}
