import { useEffect, useState } from 'react';
import type { PageDeps, PasswordStatus, User } from '../../contracts';
import { Button, ErrorState, Icon, LoadingState, PageHeader, PasswordField, SelectField, TextField } from '../../ui';
import { COLLEGES, departmentsOf, getDepartment } from '../../reference/nccu';
import { loadPreferences, savePreferences } from '../buyer/preferences';
import { PASSWORD_MIN, passwordProblem } from '../../services/authRules';
import { t, tr } from '../../i18n';

const NAME_MAX = 40;
/** 新帳號在填名字前的暫用名稱；不預填到名字欄 */
const PLACEHOLDER_NAMES = new Set(['New student']);
/** 存好後回到我的頁面，顯示「已儲存」 */
export const PROFILE_SAVED_KEY = 'rebook.profile.saved';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; me: User; password: PasswordStatus | null };

/**
 * 編輯個人檔案（獨立頁面，4 號 2026-12-04 從「我的頁面」拆出）：
 * 名字（auth.updateDisplayName）＋科系（本機偏好）＋密碼（auth.setPassword；不顯示密碼內容，修改前要輸入原密碼）。
 */
export function ProfileEditPage({ services, navigate }: PageDeps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const ur = await services.auth.getCurrentUser();
      if (!alive) return;
      if (!ur.ok) { setLoad({ state: 'error', message: ur.error.message, code: ur.error.code }); return; }
      if (!ur.data) { navigate('/verify?returnTo=%2Fprofile%2Fedit'); return; }
      const pr = services.auth.getPasswordStatus ? await services.auth.getPasswordStatus() : null;
      if (!alive) return;
      setLoad({ state: 'done', me: ur.data, password: pr?.ok ? pr.data : null });
    })();
    return () => { alive = false; };
  }, [services, navigate, reloadKey]);

  const back = () => navigate('/profile');
  if (load.state === 'loading') return <div className="proto-page"><PageHeader title="Edit profile" onBack={back} backLabel="Back to my profile" /><LoadingState /></div>;
  if (load.state === 'error') return <div className="proto-page"><PageHeader title="Edit profile" onBack={back} backLabel="Back to my profile" /><ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((n) => n + 1)} /></div>;

  return (
    <div className="proto-page">
      <PageHeader title="Edit profile" onBack={back} backLabel="Back to my profile" />
      <ProfileForm me={load.me} services={services} onSaved={() => { try { sessionStorage.setItem(PROFILE_SAVED_KEY, '1'); } catch { /* */ } back(); }} onCancel={back} />
      {load.password && services.auth.setPassword && (
        <PasswordSection
          me={load.me} status={load.password} services={services}
          onChanged={(status) => setLoad((l) => (l.state === 'done' ? { ...l, password: status } : l))}
        />
      )}
    </div>
  );
}

function ProfileForm({ me, services, onSaved, onCancel }: { me: User; services: PageDeps['services']; onSaved: () => void; onCancel: () => void }) {
  const departmentId = loadPreferences()?.departmentId ?? '';
  const canRename = Boolean(services.auth.updateDisplayName);
  const [name, setName] = useState(PLACEHOLDER_NAMES.has(me.displayName) ? '' : me.displayName);
  const [nameError, setNameError] = useState<string>();
  const [college, setCollege] = useState(getDepartment(departmentId)?.collegeId ?? 'commerce');
  const [dept, setDept] = useState(departmentId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function save() {
    if (saving) return;
    setError(undefined);
    setNameError(undefined);
    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (canRename && trimmed !== me.displayName) {
      if (!trimmed) { setNameError('Enter your name so buyers and sellers know who they’re talking to.'); return; }
      if (Array.from(trimmed).length > NAME_MAX) { setNameError(t('Name must be {n} characters or fewer.', { n: NAME_MAX })); return; }
      if (/^\d{6,}$/.test(trimmed)) { setNameError('Use your name, not your student ID.'); return; }
      setSaving(true);
      const r = await services.auth.updateDisplayName!(trimmed);
      setSaving(false);
      if (!r.ok) { setNameError(r.error.message); return; }
    }
    const prefs = loadPreferences();
    if (!savePreferences({ departmentId: dept, interests: prefs?.interests ?? [] })) { setError('Could not save your department in this browser.'); return; }
    onSaved();
  }

  return (
    <form className="proto-profile-edit" aria-labelledby="pf-basic" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2 id="pf-basic">{t('Basic info')}</h2>
      {canRename ? (
        <TextField
          label="Your name" value={name} onChange={(v) => { setName(v); setNameError(undefined); }} maxLength={NAME_MAX}
          placeholder="e.g. Doris Huang" autoComplete="name" error={nameError} hint="Shown to buyers & sellers. Use your name, not your student ID."
        />
      ) : (
        <p className="proto-hint">{t('Name changes aren’t available yet.')}</p>
      )}
      <SelectField label="College" value={college} onChange={(v) => { setCollege(v); setDept(''); }} options={COLLEGES.map((c) => ({ value: c.id, label: c.name }))} />
      <SelectField
        label="Department" value={dept} onChange={setDept} placeholder="Not set"
        options={departmentsOf(college).map((d) => ({ value: d.id, label: d.name }))}
      />
      <p className="proto-hint">{t('Email: {email} (can’t be changed)', { email: me.email })}</p>
      {error && <p className="proto-error" role="alert">{tr(error)}</p>}
      <div className="proto-profile-actions">
        <Button type="submit" loading={saving}>Save</Button>
        <Button variant="text" disabled={saving} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

/** 密碼：只顯示「已設定」與遮住的點，不顯示內容；修改時先輸入原密碼 */
function PasswordSection({ me, status, services, onChanged }: {
  me: User; status: PasswordStatus; services: PageDeps['services']; onChanged: (s: PasswordStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ current?: string; pw?: string; confirm?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const needCurrent = status.hasPassword && status.currentRequired;

  function reset() { setCurrent(''); setPw(''); setConfirm(''); setErrors({}); }

  async function save() {
    if (saving || !services.auth.setPassword) return;
    const e: typeof errors = {};
    if (needCurrent && !current) e.current = t('Enter your current password.');
    const problem = passwordProblem(pw);
    if (problem) e.pw = tr(problem);
    else if (needCurrent && pw === current) e.pw = t('Choose a password different from your current one.');
    if (!e.pw && confirm !== pw) e.confirm = t('Passwords don’t match.');
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const r = await services.auth.setPassword(pw, needCurrent ? current : undefined);
    setSaving(false);
    if (!r.ok) {
      if (r.error.code === 'CODE_INVALID') { setErrors({ current: tr(r.error.message) }); setCurrent(''); }
      else setErrors({ form: tr(r.error.message) });
      return;
    }
    reset();
    setOpen(false);
    setDone(true);
    onChanged({ hasPassword: true, currentRequired: true });
  }

  return (
    <section className="proto-profile-edit" aria-labelledby="pf-password">
      <h2 id="pf-password">{t('Password')}</h2>
      {!open ? (
        <>
          <div className="proto-password-row">
            <Icon name="lock" size={20} />
            {status.hasPassword
              ? <span className="proto-password-dots" aria-label={t('Password set (hidden)')}>••••••••</span>
              : <span className="proto-hint">{t('Not set yet. Set one to sign in with email and password.')}</span>}
            <Button variant="secondary" onClick={() => { setDone(false); setOpen(true); }}>{status.hasPassword ? 'Change password' : 'Set password'}</Button>
          </div>
          {done && <p className="proto-hint" role="status"><Icon name="check" size={16} /> {t('Password updated.')}</p>}
        </>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="proto-password-form">
          <input type="email" name="username" autoComplete="username" value={me.email} readOnly hidden />
          {needCurrent && (
            <PasswordField label="Current password" value={current} onChange={(v) => { setCurrent(v); setErrors((x) => ({ ...x, current: undefined })); }} autoComplete="current-password" error={errors.current} disabled={saving} />
          )}
          {status.hasPassword && !needCurrent && <p className="proto-hint">{t('You just signed in with an email code, so you can set a new password without the old one.')}</p>}
          <PasswordField
            label="New password" value={pw} onChange={(v) => { setPw(v); setErrors((x) => ({ ...x, pw: undefined })); }} autoComplete="new-password"
            error={errors.pw} disabled={saving} hint={t('At least {n} characters, with a letter and a number.', { n: PASSWORD_MIN })}
          />
          <PasswordField label="Confirm new password" value={confirm} onChange={(v) => { setConfirm(v); setErrors((x) => ({ ...x, confirm: undefined })); }} autoComplete="new-password" error={errors.confirm} disabled={saving} onEnter={save} />
          {errors.form && <p className="proto-error" role="alert">{errors.form}</p>}
          {needCurrent && <p className="proto-hint">{t('Forgot your current password? Sign out, then sign in with an email code to set a new one.')}</p>}
          <div className="proto-profile-actions">
            <Button type="submit" loading={saving}>Save password</Button>
            <Button variant="text" disabled={saving} onClick={() => { reset(); setOpen(false); }}>Cancel</Button>
          </div>
        </form>
      )}
    </section>
  );
}
