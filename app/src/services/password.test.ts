import { afterEach, describe, expect, it, vi } from 'vitest';
import { CODE_LOGIN_RESET_MS, passwordProblem } from './authRules';
import { configureStubAuth, createStubAuthService, DEMO_CODE } from './mockAuth';
import { createNccuAuthService, type SupabaseAuthLike } from './nccuAuth';
import { getDemoPeople } from '../app/demoShelf';
import type { AuthService } from '../contracts';

afterEach(() => { localStorage.clear(); vi.useRealTimers(); });

const EMAIL = '111306001@g.nccu.edu.tw';
const data = <T,>(r: { ok: true; data: T } | { ok: false; error: { message: string } }): T => { if (!r.ok) throw new Error(r.error.message); return r.data; };

/** 驗證碼登入 → 設定密碼 → 登出 → 密碼登入 → 改密碼（要原密碼） */
async function passwordJourney(svc: AuthService, code: string, signOut: () => Promise<void>) {
  const ch = data(await svc.beginVerification(EMAIL));
  data(await svc.verifyCode(ch.id, code));
  // 剛驗證完、還沒有密碼：不需要原密碼
  expect(data(await svc.getPasswordStatus!())).toEqual({ hasPassword: false, currentRequired: false });
  const weak = await svc.setPassword!('abcdefgh');
  expect(!weak.ok && weak.error.message).toBe('Use at least one letter and one number.');
  data(await svc.setPassword!('books2026'));
  expect(data(await svc.getPasswordStatus!())).toEqual({ hasPassword: true, currentRequired: true });

  await signOut();
  const wrong = await svc.signInWithPassword!(EMAIL, 'nope12345');
  expect(!wrong.ok && wrong.error.code).toBe('CODE_INVALID');
  const me = data(await svc.signInWithPassword!(` ${EMAIL.toUpperCase()} `, 'books2026'));
  expect(me.email).toBe(EMAIL);

  // 改密碼：沒給或給錯原密碼都不行
  const missing = await svc.setPassword!('newpass2027');
  expect(!missing.ok && missing.error.message).toBe('Enter your current password.');
  const bad = await svc.setPassword!('newpass2027', 'wrong999');
  expect(!bad.ok && bad.error.message).toBe('Your current password is wrong.');
  data(await svc.setPassword!('newpass2027', 'books2026'));
  await signOut();
  expect((await svc.signInWithPassword!(EMAIL, 'books2026')).ok).toBe(false);
  expect((await svc.signInWithPassword!(EMAIL, 'newpass2027')).ok).toBe(true);
}

describe('password rules', () => {
  it('needs 8–72 characters with a letter and a number', () => {
    expect(passwordProblem('a1')).toBe('Use at least 8 characters.');
    expect(passwordProblem('12345678')).toBe('Use at least one letter and one number.');
    expect(passwordProblem('x'.repeat(72) + '1')).toBe('Use 72 characters or fewer.');
    expect(passwordProblem('books2026')).toBeNull();
  });
});

describe('demo (mock) password sign-in', () => {
  it('first sign-in by code, then password; changing it needs the current one', async () => {
    configureStubAuth({ seedUsers: getDemoPeople });
    const svc = createStubAuthService();
    await passwordJourney(svc, DEMO_CODE, async () => { localStorage.setItem('rebook.stub4.currentUserId', ''); });
    // 不存原文密碼
    expect(localStorage.getItem('rebook.stub4.auth')).not.toContain('newpass2027');
  });

  it('forgot password: an email code allows a reset without the old password for 10 minutes', async () => {
    configureStubAuth({ seedUsers: getDemoPeople });
    const svc = createStubAuthService();
    const ch = data(await svc.beginVerification(EMAIL));
    data(await svc.verifyCode(ch.id, DEMO_CODE));
    data(await svc.setPassword!('books2026'));
    const again = data(await svc.beginVerification(EMAIL));
    data(await svc.verifyCode(again.id, DEMO_CODE));
    expect(data(await svc.getPasswordStatus!())).toEqual({ hasPassword: true, currentRequired: false });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + CODE_LOGIN_RESET_MS + 1000);
    expect(data(await svc.getPasswordStatus!()).currentRequired).toBe(true);
  });
});

describe('NCCU (Supabase) password sign-in', () => {
  it('uses Supabase passwords and checks the current password before changing it', async () => {
    configureStubAuth({ seedUsers: getDemoPeople });
    let session: unknown = null;
    const passwords = new Map<string, string>();
    const meta = new Map<string, Record<string, unknown>>();
    const updates: unknown[] = [];
    const u = (email: string) => ({ id: '11111111-1111-4111-8111-111111111111', email, email_confirmed_at: '2026-12-02T00:00:00Z', user_metadata: meta.get(email) ?? {} });
    const auth = {
      async signInWithOtp() { return { data: {}, error: null }; },
      async verifyOtp({ email, token }: { email: string; token: string }) {
        if (token !== '654321') return { data: { user: null }, error: { status: 403, message: 'bad' } };
        session = { user: u(email) }; return { data: { user: u(email), session }, error: null };
      },
      async getSession() { return { data: { session }, error: null }; },
      async updateUser(arg: { password?: string; data?: Record<string, unknown> }) {
        updates.push(arg);
        if (!session) return { data: { user: null }, error: { message: 'no session' } };
        if (arg.password) passwords.set(EMAIL, arg.password);
        meta.set(EMAIL, { ...(meta.get(EMAIL) ?? {}), ...(arg.data ?? {}) });
        session = { user: u(EMAIL) }; return { data: { user: u(EMAIL) }, error: null };
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        if (passwords.get(email) !== password) return { data: { user: null, session: null }, error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' } };
        session = { user: u(email) }; return { data: { user: u(email), session }, error: null };
      },
      async signOut() { session = null; return { error: null }; },
    };
    const svc = createNccuAuthService(auth as unknown as SupabaseAuthLike, createStubAuthService());
    await passwordJourney(svc, '654321', async () => { await svc.signOutNccu(); });
    expect(updates).toContainEqual({ password: 'books2026', data: { has_password: true } });
  });
});
