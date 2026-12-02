import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import type { PageDeps, VerificationChallenge } from '../contracts';
import { Button, Icon, MockNotice, TextField } from '../ui';
import { PrototypeBanner } from './common';
import { AUTH_MODE, NCCU_EMAIL_DOMAINS, OTP_TTL_SECONDS, isNccuEmail } from '../app/authConfig';

/**
 * Figma 01 · Sign up & verification。正式 VerifyEmailPage／VerifyCodePage 由 6 號實作。
 * 兩種模式（app/authConfig.ts）：
 * - nccu：真的寄 6 位數驗證碼到 @g.nccu.edu.tw 信箱（Supabase）。
 * - mock：不寄真信、示範碼 123456。
 * 兩者都是 5 分鐘到期、60 秒重寄、5 次錯誤上限（規則在 auth 服務，不只在按鈕）。
 * challenge 存在 URL（?challenge=）＋ sessionStorage，重整仍可繼續。
 */
export interface VerifyPrototypeProps extends PageDeps { returnTo?: string; search?: string }

const SS_KEY = 'rebook.proto.challenge';
const DEMO_CODE_HINT = '123456';
const REAL = AUTH_MODE === 'nccu';
const DOMAIN = NCCU_EMAIL_DOMAINS[0];
const DOMAINS_TEXT = NCCU_EMAIL_DOMAINS.map((d) => '@' + d).join(' or ');

function readSaved(id: string | null): VerificationChallenge | null {
  if (!id) return null;
  try {
    const c = JSON.parse(sessionStorage.getItem(SS_KEY) ?? 'null') as VerificationChallenge | null;
    return c && c.id === id ? c : null;
  } catch { return null; }
}

export function VerifyPrototype({ services, navigate, returnTo, search = '' }: VerifyPrototypeProps) {
  const challengeId = useMemo(() => new URLSearchParams(search).get('challenge'), [search]);
  const [challenge, setChallenge] = useState<VerificationChallenge | null>(() => readSaved(challengeId));
  const [email, setEmail] = useState(challenge?.email ?? '');
  const [emailError, setEmailError] = useState<string>();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [codeError, setCodeError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [busy, setBusy] = useState<'send' | 'verify' | 'resend' | null>(null);
  const [now, setNow] = useState(Date.now());
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const rt = returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : '';

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (challenge) boxes.current[0]?.focus(); }, [challenge]);

  function remember(c: VerificationChallenge) {
    try { sessionStorage.setItem(SS_KEY, JSON.stringify(c)); } catch { /* ignore */ }
    setChallenge(c);
  }

  async function send() {
    if (busy) return;
    setEmailError(undefined); setCodeError(undefined); setInfo(undefined);
    if (REAL && !isNccuEmail(email)) { setEmailError(`Use your NCCU Google email (${DOMAINS_TEXT}).`); return; }
    setBusy('send');
    const r = await services.auth.beginVerification(email);
    setBusy(null);
    if (!r.ok) { setEmailError(r.error.message); return; }
    remember(r.data);
    navigate(`/verify/code?challenge=${encodeURIComponent(r.data.id)}${rt}`);
  }

  async function resend() {
    if (!challenge || busy) return;
    setBusy('resend'); setCodeError(undefined);
    const r = await services.auth.resendCode(challenge.id);
    setBusy(null);
    if (!r.ok) { setCodeError(r.error.message); return; }
    remember(r.data);
    setDigits(Array(6).fill(''));
    setInfo(REAL ? `A new code was sent to ${r.data.email}. The old one no longer works.` : 'A new demo code was issued. The old one no longer works.');
    navigate(`/verify/code?challenge=${encodeURIComponent(r.data.id)}${rt}`);
  }

  async function verify() {
    if (!challenge || busy) return;
    const code = digits.join('');
    if (!/^\d{6}$/.test(code)) { setCodeError('Enter all 6 digits.'); return; }
    setBusy('verify'); setCodeError(undefined); setInfo(undefined);
    const r = await services.auth.verifyCode(challenge.id, code);
    setBusy(null);
    if (!r.ok) { setCodeError(r.error.message); setDigits(Array(6).fill('')); boxes.current[0]?.focus(); return; }
    try { sessionStorage.removeItem(SS_KEY); } catch { /* ignore */ }
    navigate(`/verify/result${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`);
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
  const lost = Boolean(challengeId && !challenge);

  return (
    <div className="proto-page onb-signup">
      <PrototypeBanner owner={6} feature="features/auth · VerifyEmailPage / VerifyCodePage" />
      <span className="onb-brand"><Icon name="book" size={30} /></span>
      <header className="onb-welcome">
        <h1>Welcome to<br />ReBook NCCU</h1>
        <p>Your campus. Your next chapter.</p>
      </header>

      {REAL ? (
        <MockNotice title="NCCU email verification · 政大信箱驗證">
          <p>We email a 6-digit code to your NCCU Google email (<strong>{DOMAINS_TEXT}</strong>). The older @nccu.edu.tw address can’t receive codes — use your student ID@{DOMAIN}. Codes expire in {Math.round(OTP_TTL_SECONDS / 60)} minutes; resend after 60 s; 5 wrong tries max. Check spam if it doesn’t arrive.</p>
        </MockNotice>
      ) : (
        <MockNotice title="Demo sign-in · 示範驗證">
          <p>No email is sent. Use code <strong>{DEMO_CODE_HINT}</strong>. Codes expire in 5 minutes; resend after 60 s; 5 wrong tries max. This is not an official NCCU verification.</p>
        </MockNotice>
      )}

      <section className="onb-form" aria-label="Email verification">
        <TextField
          label={REAL ? 'NCCU Google email' : 'NCCU student email'} icon="mail" type="email" autoComplete="email" placeholder={REAL ? `student ID@${DOMAIN}` : 'Enter your student email'}
          value={email} onChange={setEmail} error={emailError} disabled={Boolean(challenge)} maxLength={254}
          onKeyDown={(e) => { if (e.key === 'Enter') void send(); }}
        />
        <div className="onb-row">
          <span className="proto-hint">{challenge ? `Code sent to ${challenge.email}${REAL ? '' : ' (demo)'}` : 'We’ll send a 6-digit code.'}</span>
          {challenge
            ? <Button variant="text" onClick={() => { try { sessionStorage.removeItem(SS_KEY); } catch { /* */ } navigate(`/verify${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`); }}>Change email</Button>
            : <Button variant="text" loading={busy === 'send'} onClick={send}>Send code</Button>}
        </div>

        <fieldset className="onb-code" disabled={!challenge} aria-describedby="code-help">
          <legend>Verification code</legend>
          <div className="onb-code__boxes">
            {digits.map((d, i) => (
              <input
                key={i} ref={(el) => { boxes.current[i] = el; }} value={d} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
                maxLength={1} aria-label={`Digit ${i + 1}`} placeholder="—" aria-invalid={codeError ? true : undefined}
                onChange={(e) => setDigit(i, e.target.value)} onKeyDown={(e) => onKey(i, e)} onPaste={onPaste}
              />
            ))}
          </div>
        </fieldset>
        {codeError && <p className="rb-field__error" role="alert">{codeError}</p>}
        {info && <p className="proto-hint" role="status">{info}</p>}
        {lost && <p className="rb-field__error" role="alert">This code request is no longer available here. Enter your email and send a new code.</p>}
        <div className="onb-row" id="code-help">
          <span className="proto-hint">{challenge ? (expiresIn > 0 ? `Expires in ${Math.floor(expiresIn / 60)}:${String(expiresIn % 60).padStart(2, '0')}` : 'Code expired') : 'Check your student inbox.'}</span>
          <Button variant="text" disabled={!challenge || resendIn > 0} loading={busy === 'resend'} onClick={resend}>
            {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
          </Button>
        </div>
      </section>

      <Button fullWidth loading={busy === 'verify'} disabled={!challenge} onClick={verify}>Verify &amp; continue</Button>
      <p className="proto-meta-row"><Icon name="shield" size={20} /> {REAL ? 'Student-only trading. Your email is used only to verify you are an NCCU student.' : 'Student-only trading. Your email stays in this browser.'}</p>
      <p className="proto-hint">By continuing, you agree to our Terms &amp; Privacy Policy{REAL ? '' : ' (demo)'}.</p>
    </div>
  );
}
