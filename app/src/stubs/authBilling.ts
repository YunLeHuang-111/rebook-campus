/**
 * STUB auth／billing — 4 號暫代 6 號的服務，讓驗證流程與「進上架費頁前」可運作。
 * 替換位置：app/src/app/services.ts。6 號的 services/auth.ts、billing.ts 合併後刪除本檔。
 *
 * - 身分清單以 5 號 fixtures 的 getDemoUsers() 為種子（ID 一致，catalog／chat 才對得上）；
 *   假登入輸入新信箱時另建一個未驗證身分。
 * - 驗證碼規則依 6 號任務書暫定值：固定碼 123456、5 分鐘過期、60 秒後可重寄、最多 5 次、重寄使舊碼失效。
 *   不寄真實信件。
 * - billing：全部回 PAYMENT_REQUIRED（「待 6 號」），不做假成功。
 * 資料存在 localStorage `rebook.stub4.auth` 與 `rebook.stub4.currentUserId`。
 */
import type { AuthService, BillingService, Result, User, VerificationChallenge } from '../contracts';
import { FIXTURE_IDS, getDemoUsers } from '../fixtures';

export const DISPLAY_NAME_MAX = 40;
/** 新帳號在填名字前的暫用名稱；不以信箱帳號（學號）當名字 */
export const NEW_ACCOUNT_NAME = 'New student';

const CURRENT_USER_KEY = 'rebook.stub4.currentUserId';
const AUTH_KEY = 'rebook.stub4.auth';
const AUTH_VERSION = 3;
const LATENCY_MS = 120;
/** 第一次開啟時的身分：未驗證訪客（可瀏覽，不能聯絡／發布） */
const DEFAULT_USER_ID = FIXTURE_IDS.users.unverified;

export const DEMO_CODE = '123456';
export const CODE_TTL_MS = 5 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ok = <T,>(data: T): Result<T> => ({ ok: true, data });
const fail = <T,>(code: string, message: string): Result<T> => ({ ok: false, error: { code, message } });
const delay = () => new Promise((r) => setTimeout(r, LATENCY_MS));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

interface AuthState { version: number; users: User[]; challenges: VerificationChallenge[] }

/** 種子身分；App 以 configureStubAuth 換成 Figma 範例人物（同一組 5 號使用者 ID） */
let seedUsers: () => User[] = getDemoUsers;

export function configureStubAuth(options: { seedUsers?: () => User[] }): void {
  if (options.seedUsers) seedUsers = options.seedUsers;
}

function loadAuth(): AuthState {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) {
      const a = JSON.parse(raw) as AuthState;
      if (a.version === AUTH_VERSION && Array.isArray(a.users) && Array.isArray(a.challenges)) return a;
    }
  } catch { /* reseed */ }
  return { version: AUTH_VERSION, users: seedUsers(), challenges: [] };
}

function saveAuth(a: AuthState): boolean {
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(a)); return true; } catch { return false; }
}

function setCurrent(id: string): boolean {
  try { localStorage.setItem(CURRENT_USER_KEY, id); return true; } catch { return false; }
}

function currentUser(): User | null {
  let id: string | null = null;
  try { id = localStorage.getItem(CURRENT_USER_KEY); } catch { /* storage unavailable */ }
  return loadAuth().users.find((u) => u.id === (id ?? DEFAULT_USER_ID)) ?? null;
}

/** All demo identities (5's fixtures + accounts created by the mock sign-in). */
export function listDemoUsers(): User[] {
  return loadAuth().users;
}

/** 依 ID 查使用者（給 chat 的 getUser 與賣家名稱顯示） */
export function findUser(userId: string): User | null {
  return loadAuth().users.find((u) => u.id === userId) ?? null;
}

/** 登出：不選任何示範身分（存空字串，避免退回預設身分）；再選身分或驗證即可登入 */
export function signOutStub(): void {
  setCurrent('');
}

/** 清除 4 號暫代的身分資料與偏好（catalog／chat 由各自服務的 resetDemoData 處理） */
export function resetStubAuth(): void {
  try {
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem('rebook.buyer.prefs');
    // 舊版（合併 5 號服務前）的 stub 資料
    localStorage.removeItem('rebook.stub4.state');
  } catch { /* ignore */ }
}

function issueChallenge(a: AuthState, user: User): VerificationChallenge {
  const t = Date.now();
  // 新 challenge 使同一使用者的舊 challenge 失效
  for (const c of a.challenges) if (c.userId === user.id && c.status === 'pending') c.status = 'expired';
  const ch: VerificationChallenge = {
    id: uid('chal'), userId: user.id, email: user.email,
    expiresAt: new Date(t + CODE_TTL_MS).toISOString(), resendAfter: new Date(t + RESEND_COOLDOWN_MS).toISOString(),
    attemptsRemaining: MAX_ATTEMPTS, status: 'pending',
  };
  a.challenges.push(ch);
  return ch;
}

export function createStubAuthService(): AuthService {
  return {
    async getCurrentUser() { await delay(); return ok(clone(currentUser())); },
    async selectDemoUser(userId) {
      await delay();
      const u = loadAuth().users.find((x) => x.id === userId);
      if (!u) return fail('NOT_FOUND', 'Unknown demo user.');
      if (!setCurrent(u.id)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(u));
    },
    /** Mock sign-in: the email picks an existing demo identity or creates one; never sends a real email. */
    async beginVerification(email) {
      await delay();
      const e = email.trim().toLowerCase();
      if (!EMAIL_RE.test(e) || e.length > 254) return fail('VALIDATION_ERROR', 'Enter a valid email address.');
      const a = loadAuth();
      let user = a.users.find((u) => u.email.toLowerCase() === e);
      if (!user) {
        // 不用信箱帳號（多半是學號）當名字；驗證後在個人化頁填名字
        user = { id: uid('user'), displayName: NEW_ACCOUNT_NAME, email: e, verificationStatus: 'unverified' };
        a.users.push(user);
      }
      const ch = issueChallenge(a, user);
      if (!saveAuth(a) || !setCurrent(user.id)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(ch));
    },
    async verifyCode(challengeId, code) {
      await delay();
      const a = loadAuth();
      const ch = a.challenges.find((c) => c.id === challengeId);
      if (!ch) return fail('NOT_FOUND', 'This code request was not found. Send a new code.');
      if (ch.status === 'completed') return fail('CONFLICT', 'This code was already used.');
      if (ch.status === 'expired' || Date.parse(ch.expiresAt) <= Date.now()) {
        ch.status = 'expired'; saveAuth(a);
        return fail('CODE_EXPIRED', 'This code has expired. Send a new code.');
      }
      if (ch.attemptsRemaining <= 0) return fail('CODE_INVALID', 'Too many wrong codes. Send a new code.');
      if (!/^\d{6}$/.test(code.trim()) || code.trim() !== DEMO_CODE) {
        ch.attemptsRemaining -= 1;
        if (ch.attemptsRemaining <= 0) ch.status = 'expired';
        saveAuth(a);
        return fail('CODE_INVALID', ch.attemptsRemaining > 0 ? `Wrong code. ${ch.attemptsRemaining} tries left.` : 'Too many wrong codes. Send a new code.');
      }
      ch.status = 'completed';
      const user = a.users.find((u) => u.id === ch.userId);
      if (!user) return fail('NOT_FOUND', 'Account not found.');
      user.verificationStatus = 'demoVerified';
      if (!saveAuth(a) || !setCurrent(user.id)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(user));
    },
    async resendCode(challengeId) {
      await delay();
      const a = loadAuth();
      const ch = a.challenges.find((c) => c.id === challengeId);
      if (!ch) return fail('NOT_FOUND', 'This code request was not found.');
      if (ch.status === 'completed') return fail('CONFLICT', 'You are already verified.');
      const wait = Date.parse(ch.resendAfter) - Date.now();
      if (wait > 0) return fail('RESEND_TOO_SOON', `You can resend in ${Math.ceil(wait / 1000)} s.`);
      const user = a.users.find((u) => u.id === ch.userId);
      if (!user) return fail('NOT_FOUND', 'Account not found.');
      const next = issueChallenge(a, user);
      if (!saveAuth(a)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(next));
    },
    async updateDisplayName(displayName) {
      await delay();
      const name = displayName.trim().replace(/\s+/g, ' ');
      if (!name) return fail('VALIDATION_ERROR', 'Enter your name.');
      if (Array.from(name).length > DISPLAY_NAME_MAX) return fail('VALIDATION_ERROR', `Name must be ${DISPLAY_NAME_MAX} characters or fewer.`);
      const me = currentUser();
      if (!me) return fail('UNVERIFIED', 'Sign in first.');
      const a = loadAuth();
      const user = a.users.find((u) => u.id === me.id);
      if (!user) return fail('NOT_FOUND', 'Account not found.');
      user.displayName = name;
      if (!saveAuth(a)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(user));
    },
  };
}

export function createStubBillingService(): BillingService {
  const notYet = <T,>() => fail<T>('PAYMENT_REQUIRED', 'Stub: listing fee & mock payment are implemented by role 6.');
  return {
    async quoteListingFee() { await delay(); return notYet(); },
    async createOrder() { await delay(); return notYet(); },
    async getOrder() { await delay(); return notYet(); },
    async simulatePayment() { await delay(); return notYet(); },
    async listOwnOrders() { await delay(); return ok([]); },
    async getPaidEntitlement() { await delay(); return ok({ paid: false }); },
  };
}
