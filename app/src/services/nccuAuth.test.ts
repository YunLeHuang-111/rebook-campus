import { afterEach, describe, expect, it, vi } from 'vitest';
import { RESEND_SECONDS, isVerificationEmail } from './authRules';
import { createNccuAuthService, type SupabaseAuthLike } from './nccuAuth';
import { configureStubAuth, createStubAuthService } from './mockAuth';
import { DEMO_PEOPLE, getDemoPeople } from '../app/demoShelf';

afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

/** 假的 Supabase auth：正確碼 654321；記錄寄出的信 */
function fakeSupabase(opts: { rejectSignup?: boolean } = {}) {
  const sent: string[] = [];
  const passwords = new Map<string, string>();
  const metas = new Map<string, Record<string, unknown>>();
  const passwordTries: string[] = [];
  let session: { user: Record<string, unknown> } | null = null;
  const user = (email: string, meta: Record<string, unknown> = {}) => ({ id: 'supa-user-1', email, email_confirmed_at: '2026-12-02T00:00:00Z', user_metadata: meta });
  const auth = {
    async signInWithOtp({ email }: { email: string }) {
      if (opts.rejectSignup) return { data: {}, error: { code: 'hook_timeout_after_retry', status: 403, message: 'blocked by hook' } };
      sent.push(email);
      return { data: {}, error: null };
    },
    async verifyOtp({ email, token }: { email: string; token: string }) {
      if (token !== '654321') return { data: { user: null, session: null }, error: { code: 'otp_expired', status: 403, message: 'Token has expired or is invalid' } };
      session = { user: user(email, metas.get(email) ?? {}) };
      return { data: { user: session.user, session }, error: null };
    },
    async getSession() { return { data: { session }, error: null }; },
    async updateUser({ data, password }: { data?: Record<string, unknown>; password?: string }) {
      if (!session) return { data: { user: null }, error: { message: 'no session' } };
      if (password !== undefined) {
        if (password === passwords.get(session.user.email as string)) return { data: { user: null }, error: { code: 'same_password', status: 422, message: 'same' } };
        passwords.set(session.user.email as string, password);
      }
      session = { user: { ...session.user, user_metadata: { ...(session.user.user_metadata as object), ...(data ?? {}) } } };
      metas.set(session.user.email as string, session.user.user_metadata as Record<string, unknown>);
      return { data: { user: session.user }, error: null };
    },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      passwordTries.push(email);
      if (!passwords.has(email) || passwords.get(email) !== password) return { data: { user: null, session: null }, error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' } };
      session = { user: user(email, metas.get(email) ?? {}) };
      return { data: { user: session.user, session }, error: null };
    },
    async signOut() { session = null; return { error: null }; },
  };
  return { auth: auth as unknown as SupabaseAuthLike, sent, passwords, passwordTries };
}

function setup(opts?: { rejectSignup?: boolean }) {
  configureStubAuth({ seedUsers: getDemoPeople });
  const fake = fakeSupabase(opts);
  return { ...fake, svc: createNccuAuthService(fake.auth, createStubAuthService()) };
}

describe('NCCU email verification (Supabase OTP)', () => {
  it('accepts only @g.nccu.edu.tw (NCCU Google email)', () => {
    expect(isVerificationEmail('111306001@g.nccu.edu.tw')).toBe(true);
    expect(isVerificationEmail(' 111306001@G.NCCU.EDU.TW ')).toBe(true);
    expect(isVerificationEmail('111306001@nccu.edu.tw')).toBe(false);
    expect(isVerificationEmail('someone@gmail.com')).toBe(false);
    expect(isVerificationEmail('x@mail.nccu.edu.tw')).toBe(false);
    expect(isVerificationEmail('x@g.nccu.edu.tw.evil.com')).toBe(false);
  });

  it('rejects non-NCCU email (and the old @nccu.edu.tw) without sending anything', async () => {
    const { svc, sent } = setup();
    for (const email of ['someone@gmail.com', '111306001@nccu.edu.tw']) {
      const r = await svc.beginVerification(email);
      expect(!r.ok && r.error.code).toBe('VALIDATION_ERROR');
    }
    expect(sent).toEqual([]);
  });

  it('sends a real code; wrong code counts down; right code → nccuVerified', async () => {
    const { svc, sent } = setup();
    const c = await svc.beginVerification('111306001@g.nccu.edu.tw');
    if (!c.ok) throw new Error(c.error.message);
    expect(sent).toEqual(['111306001@g.nccu.edu.tw']);
    const bad = await svc.verifyCode(c.data.id, '000000');
    expect(!bad.ok && bad.error.message).toMatch(/4 tries left/);
    const good = await svc.verifyCode(c.data.id, '654321');
    expect(good.ok && good.data.verificationStatus).toBe('nccuVerified');
    const me = await svc.getCurrentUser();
    expect(me.ok && me.data?.email).toBe('111306001@g.nccu.edu.tw');
    expect(me.ok && me.data?.displayName).not.toMatch(/111306001/);
  });

  it('server-side rejection (Supabase hook) is shown as NCCU-only', async () => {
    const { svc } = setup({ rejectSignup: true });
    const r = await svc.beginVerification('111306001@g.nccu.edu.tw');
    expect(!r.ok && r.error.message).toMatch(/Only NCCU Google email/);
  });

  it('resend has a cooldown and invalidates the old challenge', async () => {
    const { svc, sent } = setup();
    const c = await svc.beginVerification('111306001@g.nccu.edu.tw');
    if (!c.ok) throw new Error();
    expect((await svc.resendCode(c.data.id)).ok).toBe(false);
    const t0 = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(t0 + (RESEND_SECONDS + 1) * 1000);
    const again = await svc.resendCode(c.data.id);
    if (!again.ok) throw new Error(again.error.message);
    expect(sent.length).toBe(2);
    const old = await svc.verifyCode(c.data.id, '654321');
    expect(!old.ok && old.error.code).toBe('CODE_EXPIRED');
  });

  it('display name is saved to the NCCU account; demo identities still switchable', async () => {
    const { svc } = setup();
    const c = await svc.beginVerification('111306001@g.nccu.edu.tw');
    if (!c.ok) throw new Error();
    await svc.verifyCode(c.data.id, '654321');
    const named = await svc.updateDisplayName!('王小明');
    expect(named.ok && named.data.displayName).toBe('王小明');
    await svc.selectDemoUser(DEMO_PEOPLE.doris);
    const asDoris = await svc.getCurrentUser();
    expect(asDoris.ok && asDoris.data?.displayName).toBe('Doris Huang');
    await svc.selectDemoUser('supa-user-1');
    const back = await svc.getCurrentUser();
    expect(back.ok && back.data?.displayName).toBe('王小明');
  });
});

describe('network failure', () => {
  it('shows a clear message when Supabase cannot be reached', async () => {
    configureStubAuth({ seedUsers: getDemoPeople });
    const fake = fakeSupabase();
    (fake.auth as unknown as { signInWithOtp: () => Promise<unknown> }).signInWithOtp = async () => ({ data: {}, error: { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' } });
    const svc = createNccuAuthService(fake.auth, createStubAuthService());
    const r = await svc.beginVerification('111306001@g.nccu.edu.tw');
    expect(!r.ok && r.error.message).toMatch(/Could not reach the sign-in service/);
  });
});
