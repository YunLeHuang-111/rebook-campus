import { afterEach, describe, expect, it, vi } from 'vitest';
import { CODE_TTL_MS, DEMO_CODE, RESEND_COOLDOWN_MS, createStubAuthService, signOutStub } from './authBilling';

afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

describe('mock email verification (rules enforced in the service)', () => {
  it('rejects bad email; new email creates an unverified demo identity', async () => {
    const s = { auth: createStubAuthService() };
    expect((await s.auth.beginVerification('not-an-email')).ok).toBe(false);
    const c = await s.auth.beginVerification('new.student@example.test');
    if (!c.ok) throw new Error(c.error.message);
    const me = await s.auth.getCurrentUser();
    expect(me.ok && me.data?.verificationStatus).toBe('unverified');
    expect(me.ok && me.data?.email).toBe('new.student@example.test');
  });

  it('wrong codes count down, then lock; correct code marks demoVerified', async () => {
    const s = { auth: createStubAuthService() };
    const c = await s.auth.beginVerification('guest@example.com');
    if (!c.ok) throw new Error();
    const bad = await s.auth.verifyCode(c.data.id, '000000');
    expect(!bad.ok && bad.error.message).toMatch(/4 tries left/);
    const good = await s.auth.verifyCode(c.data.id, DEMO_CODE);
    expect(good.ok && good.data.verificationStatus).toBe('demoVerified');
    expect((await s.auth.verifyCode(c.data.id, DEMO_CODE)).ok).toBe(false); // single use
  });

  it('expired code is refused', async () => {
    const s = { auth: createStubAuthService() };
    const c = await s.auth.beginVerification('guest@example.com');
    if (!c.ok) throw new Error();
    const t0 = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(t0 + CODE_TTL_MS + 1000);
    const r = await s.auth.verifyCode(c.data.id, DEMO_CODE);
    expect(!r.ok && r.error.code).toBe('CODE_EXPIRED');
  });

  it('resend has a cooldown and invalidates the old code', async () => {
    const s = { auth: createStubAuthService() };
    const c = await s.auth.beginVerification('guest@example.com');
    if (!c.ok) throw new Error();
    const soon = await s.auth.resendCode(c.data.id);
    expect(!soon.ok && soon.error.code).toBe('RESEND_TOO_SOON');
    const t0 = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(t0 + RESEND_COOLDOWN_MS + 1000);
    const again = await s.auth.resendCode(c.data.id);
    if (!again.ok) throw new Error(again.error.message);
    const old = await s.auth.verifyCode(c.data.id, DEMO_CODE);
    expect(!old.ok && old.error.code).toBe('CODE_EXPIRED');
    expect((await s.auth.verifyCode(again.data.id, DEMO_CODE)).ok).toBe(true);
  });
});

describe('display name (no student ID as name)', () => {
  it('new sign-up is not named after the email, and can set a real name', async () => {
    const s = { auth: createStubAuthService() };
    const c = await s.auth.beginVerification('111306001@nccu.edu.tw');
    if (!c.ok) throw new Error();
    const me = await s.auth.getCurrentUser();
    expect(me.ok && me.data?.displayName).not.toMatch(/111306001/);
    expect((await s.auth.updateDisplayName!('   ')).ok).toBe(false);
    const r = await s.auth.updateDisplayName!('  黃允樂  ');
    expect(r.ok && r.data.displayName).toBe('黃允樂');
    const after = await s.auth.getCurrentUser();
    expect(after.ok && after.data?.displayName).toBe('黃允樂');
  });
});

describe('sign out', () => {
  it('leaves no current user until an identity is chosen again', async () => {
    const auth = createStubAuthService();
    const before = await auth.getCurrentUser();
    if (!before.ok || !before.data) throw new Error('expected a default demo user');
    signOutStub();
    const out = await auth.getCurrentUser();
    expect(out.ok && out.data).toBeNull();
    const back = await auth.selectDemoUser(before.data.id);
    expect(back.ok && back.data.id).toBe(before.data.id);
  });
});
