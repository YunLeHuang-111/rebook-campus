import { useEffect, useState } from 'react';
import { isVerified, type PageDeps, type PasswordStatus, type User } from '../../contracts';
import { Button, Icon, LoadingState, PasswordField } from '../../ui';
import { t, tr } from '../../i18n';
import { PASSWORD_MIN, passwordProblem } from '../../services/authRules';
import { PASSWORD_HINT_KEY } from './VerifyForm';
import { AUTH_MODE } from '../../app/authConfig';

type Load = { state: 'loading' } | { state: 'done'; me: User; status: PasswordStatus };

/**
 * 驗證完信箱後設定密碼（4 號，2026-12-04）。之後用「信箱＋密碼」登入，不用每次收驗證碼。
 * - 還沒有密碼：一定要設定（伺服器出錯時才可以先跳過）。
 * - 已經有密碼（忘記密碼，用驗證碼登入）：可以設定新密碼，或保留原本的密碼。
 */
export function SetPasswordPage({ services, navigate, returnTo }: PageDeps & { returnTo?: string }) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwError, setPwError] = useState<string>();
  const [confirmError, setConfirmError] = useState<string>();
  const [error, setError] = useState<{ code: string; message: string }>();
  const [saving, setSaving] = useState(false);
  const rt = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
  const next = `/verify/result${rt}`;

  useEffect(() => {
    let alive = true;
    (async () => {
      const ur = await services.auth.getCurrentUser();
      const me = ur.ok ? ur.data : null;
      if (!alive) return;
      if (!me || !isVerified(me.verificationStatus) || !services.auth.getPasswordStatus) { navigate(me ? next : `/verify${rt}`); return; }
      const sr = await services.auth.getPasswordStatus();
      if (!alive) return;
      setLoad({ state: 'done', me, status: sr.ok ? sr.data : { hasPassword: false, currentRequired: false } });
    })();
    return () => { alive = false; };
  }, [services, navigate, next, rt]);

  async function save() {
    if (saving || !services.auth.setPassword) return;
    setPwError(undefined); setConfirmError(undefined); setError(undefined);
    const problem = passwordProblem(pw);
    if (problem) { setPwError(tr(problem)); return; }
    if (confirm !== pw) { setConfirmError(t('Passwords don’t match.')); return; }
    setSaving(true);
    const r = await services.auth.setPassword(pw);
    setSaving(false);
    if (!r.ok) { setError(r.error); return; }
    try { localStorage.setItem(PASSWORD_HINT_KEY, r.data.email); } catch { /* ignore */ }
    navigate(next);
  }

  if (load.state === 'loading') return <div className="proto-page"><LoadingState /></div>;
  const { me, status } = load;
  const canSkip = status.hasPassword || (error && error.code !== 'VALIDATION_ERROR' && error.code !== 'CODE_INVALID');

  return (
    <div className="proto-page onb-signup">
      <span className="onb-brand"><Icon name="lock" size={30} /></span>
      <header className="onb-welcome">
        <h1>{t(status.hasPassword ? 'Set a new password' : 'Set your password')}</h1>
        <p>{t('Email verified. Next time, sign in with {email} and this password — no code needed.', { email: me.email })}</p>
      </header>
      <form className="onb-form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        {/* 讓瀏覽器的密碼管理員知道是哪個帳號 */}
        <input type="email" name="username" autoComplete="username" value={me.email} readOnly hidden />
        <PasswordField
          label="New password" value={pw} onChange={(v) => { setPw(v); setPwError(undefined); }} autoComplete="new-password"
          error={pwError} disabled={saving} hint={t('At least {n} characters, with a letter and a number.', { n: PASSWORD_MIN })}
        />
        <PasswordField label="Confirm new password" value={confirm} onChange={(v) => { setConfirm(v); setConfirmError(undefined); }} autoComplete="new-password" error={confirmError} disabled={saving} onEnter={save} />
        {error && <p className="proto-error" role="alert">{tr(error.message)}</p>}
        <Button type="submit" fullWidth loading={saving}>Save password & continue</Button>
        {canSkip && (
          <Button variant="secondary" fullWidth disabled={saving} onClick={() => navigate(next)}>
            {status.hasPassword ? 'Keep my current password' : 'Set it later in Edit profile'}
          </Button>
        )}
      </form>
      <p className="proto-meta-row"><Icon name="shield" size={20} /> {t(AUTH_MODE === 'nccu' ? 'Your password is stored only as a secure hash by the sign-in service. We never see or save it.' : 'Demo: your password is saved only as a hash in this browser.')}</p>
    </div>
  );
}
