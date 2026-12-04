import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import type { PageDeps, VerificationChallenge } from '../../contracts';
import { Button, Icon, LanguageToggle, MockNotice, PasswordField, TextField } from '../../ui';
import { CODE_TTL_MS, DEMO_CODE } from '../../services/mockAuth';
import { AUTH_MODE, OTP_TTL_SECONDS } from '../../app/authConfig';
import { getLang, t, tr } from '../../i18n';

import { MAX_ATTEMPTS, NCCU_EMAIL_DOMAIN, RESEND_SECONDS, isVerificationEmail } from '../../services/authRules';

export interface VerifyFormProps extends PageDeps {
  returnTo?: string;
  challengeId?: string | null;
  step: 'email' | 'code';
}

const SS_KEY = 'rebook.proto.challenge';
/** 這台裝置曾用密碼登入或設定過密碼 → 登入頁預設顯示「密碼登入」 */
export const PASSWORD_HINT_KEY = 'rebook.auth.lastPasswordEmail';
function lastPasswordEmail(): string {
  try { return localStorage.getItem(PASSWORD_HINT_KEY) ?? ''; } catch { return ''; }
}
const REAL = AUTH_MODE === 'nccu';

function readSaved(id: string | null): VerificationChallenge | null {
  if (!id) return null;
  try {
    const c = JSON.parse(sessionStorage.getItem(SS_KEY) ?? 'null') as VerificationChallenge | null;
    return c && c.id === id ? c : null;
  } catch { return null; }
}

export function VerifyForm({ services, navigate, returnTo, challengeId = null, step }: VerifyFormProps) {
  const [challenge, setChallenge] = useState<VerificationChallenge | null>(() => readSaved(challengeId));
  const canPassword = Boolean(services.auth.signInWithPassword);
  // 第一次登入用驗證碼；之後用密碼（這台裝置記得上次用密碼登入的信箱，就預設密碼登入）
  const [mode, setMode] = useState<'password' | 'code'>(() => (step === 'email' && canPassword && lastPasswordEmail() ? 'password' : 'code'));
  const [email, setEmail] = useState(challenge?.email ?? lastPasswordEmail());
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string>();
  const [emailError, setEmailError] = useState<string>();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [codeError, setCodeError] = useState<string>();
  const [busy, setBusy] = useState<'send' | 'verify' | 'resend' | 'password' | null>(null);
  const [now, setNow] = useState(Date.now());
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const rt = returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : '';

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { if (challenge && !busy) boxes.current[0]?.focus(); }, [challenge, busy]);

  function remember(c: VerificationChallenge) {
    try { sessionStorage.setItem(SS_KEY, JSON.stringify(c)); } catch { /* ignore */ }
    setChallenge(c);
  }

  async function send() {
    if (busy) return;
    setEmailError(undefined); setCodeError(undefined);
    if (!isVerificationEmail(email)) { setEmailError(t('Use your NCCU Google email (@{domain}).', { domain: NCCU_EMAIL_DOMAIN })); return; }
    setBusy('send');
    const r = await services.auth.beginVerification(email);
    setBusy(null);
    if (!r.ok) { setEmailError(tr(r.error.message)); return; }
    remember(r.data);
    navigate(`/verify/code?challenge=${encodeURIComponent(r.data.id)}${rt}`);
  }

  async function signInWithPassword() {
    if (busy || !services.auth.signInWithPassword) return;
    setEmailError(undefined); setPasswordError(undefined);
    if (!isVerificationEmail(email)) { setEmailError(t('Use your NCCU Google email (@{domain}).', { domain: NCCU_EMAIL_DOMAIN })); return; }
    if (!password) { setPasswordError(t('Enter your password.')); return; }
    setBusy('password');
    const r = await services.auth.signInWithPassword(email, password);
    setBusy(null);
    if (!r.ok) { setPasswordError(tr(r.error.message)); setPassword(''); return; }
    try { localStorage.setItem(PASSWORD_HINT_KEY, r.data.email); } catch { /* ignore */ }
    navigate(returnTo ?? '/');
  }

  async function resend() {
    if (!challenge || busy) return;
    setBusy('resend'); setCodeError(undefined);
    const r = await services.auth.resendCode(challenge.id);
    setBusy(null);
    if (!r.ok) { setCodeError(tr(r.error.message)); return; }
    remember(r.data);
    setDigits(Array(6).fill(''));
    navigate(`/verify/code?challenge=${encodeURIComponent(r.data.id)}${rt}`);
  }

  async function verify() {
    if (!challenge || busy) return;
    const code = digits.join('');
    if (!/^\d{6}$/.test(code)) { setCodeError(t('Enter all 6 digits.')); return; }
    setBusy('verify'); setCodeError(undefined);
    const r = await services.auth.verifyCode(challenge.id, code);
    setBusy(null);
    if (!r.ok) { setCodeError(tr(r.error.message)); setDigits(Array(6).fill('')); boxes.current[0]?.focus(); return; }
    try { sessionStorage.removeItem(SS_KEY); } catch { /* ignore */ }
    // 驗證完信箱 → 設定密碼（之後就用密碼登入）
    const next = canPassword ? '/verify/password' : '/verify/result';
    navigate(`${next}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`);
  }

  function setDigit(i: number, v: string) {
    const d = v.replace(/\D/g, '').slice(-1);
    setDigits((xs) => xs.map((x, j) => (j === i ? d : x)));
    if (d && i < 5) boxes.current[i + 1]?.focus();
  }
  function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === 'Enter') void verify();
  }
  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!p) return;
    e.preventDefault();
    setDigits(Array.from({ length: 6 }, (_, j) => p[j] ?? ''));
    boxes.current[Math.min(p.length, 5)]?.focus();
  }

  const resendIn = challenge ? Math.max(0, Math.ceil((Date.parse(challenge.resendAfter) - now) / 1000)) : 0;
  const expiresIn = challenge ? Math.max(0, Math.ceil((Date.parse(challenge.expiresAt) - now) / 1000)) : 0;
  const lost = step === 'code' && !challenge;

  return (
    <div className="proto-page onb-signup">
      <div className="onb-topbar">
        <span className="onb-brand"><Icon name="book" size={30} /></span>
        <LanguageToggle />
      </div>
      <header className="onb-welcome">
        <h1>{t('Welcome to')}<br />ReBook NCCU</h1>
        <p>{t('Your campus. Your next chapter.')}</p>
      </header>

      {step === 'email' && canPassword && (
        <div className="onb-modes" role="group" aria-label={t('How to sign in')}>
          <button type="button" aria-pressed={mode === 'password'} className={mode === 'password' ? 'is-active' : ''} onClick={() => { setMode('password'); setEmailError(undefined); }}>{t('Password')}</button>
          <button type="button" aria-pressed={mode === 'code'} className={mode === 'code' ? 'is-active' : ''} onClick={() => { setMode('code'); setEmailError(undefined); setPasswordError(undefined); }}>{t('First time / forgot password')}</button>
        </div>
      )}

      {mode === 'password' ? (
        <section className="onb-form" aria-label={t('Sign in with password')}>
          <TextField
            label={REAL ? 'NCCU Google email' : 'NCCU student email'} icon="mail" type="email" autoComplete="username" placeholder={REAL ? `${t('student ID')}@${NCCU_EMAIL_DOMAIN}` : `demo.student@${NCCU_EMAIL_DOMAIN}`}
            value={email} onChange={setEmail} error={emailError} disabled={busy !== null} maxLength={254}
          />
          <PasswordField label="Password" value={password} onChange={(v) => { setPassword(v); setPasswordError(undefined); }} autoComplete="current-password" error={passwordError} disabled={busy !== null} onEnter={signInWithPassword} />
          <Button fullWidth loading={busy === 'password'} onClick={signInWithPassword}>Sign in</Button>
          <p className="proto-hint">
            {t('First time here or forgot your password?')}{' '}
            <button type="button" className="onb-linkbtn" onClick={() => { setMode('code'); setPasswordError(undefined); }}>{t('Sign in with an email code')}</button>
          </p>
          <p className="onb-privacy">
            {t('By continuing, you agree to our')}{getLang() === 'en' ? ' ' : ''}
            <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}>{t('Privacy notice')}</a>{t('.')}
          </p>
        </section>
      ) : <>
      {REAL ? (
        <MockNotice title="NCCU email verification">
          <p>{t('We email a 6-digit code to your NCCU Google email (@{domain}). The older @nccu.edu.tw address can’t receive codes — use your student ID@{domain}. Codes expire in {min} minutes; resend after {sec} s, with up to {max} wrong tries. Check spam if it doesn’t arrive.', { domain: NCCU_EMAIL_DOMAIN, min: Math.round(OTP_TTL_SECONDS / 60), sec: RESEND_SECONDS, max: MAX_ATTEMPTS })}</p>
        </MockNotice>
      ) : (
        <MockNotice title="Demo sign-in">
          <p>{t('No email is sent. Use code {code}. Codes expire in {min} minutes; resend after {sec} s, with up to {max} wrong tries. This is not an official NCCU verification.', { code: DEMO_CODE, min: CODE_TTL_MS / 60000, sec: RESEND_SECONDS, max: MAX_ATTEMPTS })}</p>
        </MockNotice>
      )}

      <section className="onb-form" aria-label={t('Email verification')}>
        <TextField
          label={REAL ? 'NCCU Google email' : 'NCCU student email'} icon="mail" type="email" autoComplete="email" placeholder={REAL ? `${t('student ID')}@${NCCU_EMAIL_DOMAIN}` : `demo.student@${NCCU_EMAIL_DOMAIN}`}
          value={email} onChange={setEmail} error={emailError} disabled={Boolean(challenge) || busy !== null} maxLength={254}
          onKeyDown={(e) => { if (e.key === 'Enter') void send(); }}
        />
        <div className="onb-row">
          <span className="proto-hint">{challenge ? t(REAL ? 'Code sent to {email}' : 'Code sent to {email} (demo)', { email: challenge.email }) : t('We’ll send a 6-digit code.')}</span>
          {challenge
            ? <Button variant="text" disabled={busy !== null} onClick={() => { try { sessionStorage.removeItem(SS_KEY); } catch { /* */ } navigate(`/verify${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`); }}>Change email</Button>
            : <Button variant="text" loading={busy === 'send'} onClick={send}>Send code</Button>}
        </div>
        {!challenge && (
          <p className="onb-privacy">
            {t('By continuing, you agree to our')}{getLang() === 'en' ? ' ' : ''}
            <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}>{t('Privacy notice')}</a>{t('.')}
          </p>
        )}

        {step === 'code' && challenge && <fieldset className="onb-code" disabled={busy !== null} aria-describedby="code-help">
          <legend>{t('Verification code')}</legend>
          <div className="onb-code__boxes">
            {digits.map((d, i) => (
              <input
                key={i} ref={(el) => { boxes.current[i] = el; }} value={d} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
                maxLength={1} aria-label={t('Digit {n}', { n: i + 1 })} placeholder="—" aria-invalid={codeError ? true : undefined}
                onChange={(e) => setDigit(i, e.target.value)} onKeyDown={(e) => onKey(i, e)} onPaste={onPaste}
              />
            ))}
          </div>
        </fieldset>}
        {codeError && <p className="rb-field__error" role="alert">{codeError}</p>}
        {lost && <p className="rb-field__error" role="alert">{t('This code request is no longer available here. Enter your email and send a new code.')}</p>}
        {challenge && <div className="onb-row" id="code-help">
          <span className="proto-hint">{expiresIn > 0 ? t('Expires in {time}', { time: `${Math.floor(expiresIn / 60)}:${String(expiresIn % 60).padStart(2, '0')}` }) : t('Code expired')}</span>
          <Button variant="text" disabled={busy !== null || resendIn > 0} loading={busy === 'resend'} onClick={resend}>
            {resendIn > 0 ? t('Resend in {n}s', { n: resendIn }) : t('Resend code')}
          </Button>
        </div>}
      </section>

      {challenge && <Button fullWidth loading={busy === 'verify'} disabled={busy !== null || expiresIn === 0} onClick={verify}>{t('Verify & continue')}</Button>}
      </>}
      <p className="proto-meta-row"><Icon name="shield" size={20} /> {t(REAL ? 'Student-only trading. Your email is used only to verify you are an NCCU student.' : 'Student-only trading. Your email stays in this browser.')}</p>
    </div>
  );
}
