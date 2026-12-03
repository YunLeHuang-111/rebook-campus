import { useEffect, useState } from 'react';
import { isVerified, type PageDeps, type User } from '../../contracts';
import { Badge, Button, Chip, Icon, SelectField, TextField, VERIFICATION_LABEL } from '../../ui';
import { COLLEGES, departmentsOf, getDepartment } from '../../reference/nccu';
import { INTEREST_OPTIONS, loadPreferences, savePreferences } from './preferences';
import { t, tr } from '../../i18n';

export interface PreferencesPageProps extends PageDeps { returnTo?: string }

/** 新帳號在填名字前的暫用名稱（與 auth 暫代服務一致）；不預填到名字欄 */
const PLACEHOLDER_NAMES = new Set(['New student']);
const NAME_MAX = 40;

/**
 * Figma 02 · Preferences「Make it your bookshelf」。科系改為政大全部科系（先選學院再選系）。
 * 4 號補充：最上方填顯示名稱（auth.updateDisplayName，契約補充待 6 號確認），避免用信箱帳號（學號）當名字。
 */
export function PreferencesPage({ services, navigate, returnTo }: PreferencesPageProps) {
  const saved = loadPreferences();
  const [me, setMe] = useState<User | null>(null);
  const [college, setCollege] = useState(getDepartment(saved?.departmentId)?.collegeId ?? 'commerce');
  const [department, setDepartment] = useState(saved?.departmentId ?? '');
  const [interests, setInterests] = useState<string[]>(saved?.interests ?? []);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const next = returnTo ?? '/';
  const canRename = Boolean(me && services.auth.updateDisplayName);

  useEffect(() => {
    let alive = true;
    services.auth.getCurrentUser().then((r) => {
      if (!alive || !r.ok) return;
      setMe(r.data);
      if (r.data && !PLACEHOLDER_NAMES.has(r.data.displayName)) setName(r.data.displayName);
    });
    return () => { alive = false; };
  }, [services]);

  async function finish() {
    if (saving) return;
    setError(undefined);
    setNameError(undefined);
    const trimmed = name.trim();
    if (canRename && me && trimmed !== me.displayName) {
      if (!trimmed) { setNameError('Enter your name so buyers and sellers know who they’re talking to.'); return; }
      setSaving(true);
      const r = await services.auth.updateDisplayName!(trimmed);
      setSaving(false);
      if (!r.ok) { setNameError(r.error.message); return; }
      setMe(r.data);
    }
    if (!savePreferences({ departmentId: department, interests })) { setError('Could not save preferences in this browser.'); return; }
    navigate(next);
  }

  const toggle = (id: string) => setInterests((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  return (
    <div className="buyer-page onb-page">
      <div className="onb-topbar">
        <button type="button" className="rb-icon-button" aria-label={t('Back')} onClick={() => navigate(next)}><Icon name="back" /></button>
        <Button variant="text" onClick={() => navigate(next)}>Skip for now</Button>
      </div>
      <div className="onb-progress" aria-label={t('Step 2 of 2')}><span /><span /></div>

      <header className="onb-heading">
        <h1>{t('Make it your bookshelf')}</h1>
        <p>{t('Choose your department and interests. We’ll help you find books for your next class.')}</p>
      </header>
      {me && (
        <Badge tone={isVerified(me.verificationStatus) ? 'neutral' : 'warning'} icon="shield">
          {VERIFICATION_LABEL[me.verificationStatus]}
        </Badge>
      )}

      {canRename && (
        <section className="onb-section" aria-labelledby="onb-name">
          <div className="onb-section__heading"><h2 id="onb-name">{t('Your name')}</h2><span>{t('Shown to buyers & sellers')}</span></div>
          <TextField
            label="Display name" hideLabel value={name} onChange={(v) => { setName(v); setNameError(undefined); }} maxLength={NAME_MAX}
            placeholder="e.g. Doris Huang" autoComplete="name" error={nameError}
            hint="Use your name, not your student ID."
          />
        </section>
      )}

      <section className="onb-section" aria-labelledby="onb-dept">
        <div className="onb-section__heading"><h2 id="onb-dept">{t('Your department')}</h2><span>{t('Select one')}</span></div>
        <SelectField label="College" value={college} onChange={(v) => { setCollege(v); setDepartment(''); }} options={COLLEGES.map((c) => ({ value: c.id, label: c.name }))} />
        <div className="onb-chips" role="radiogroup" aria-label={t('Department')}>
          {departmentsOf(college).map((d) => (
            <Chip key={d.id} selected={department === d.id} onClick={() => setDepartment(department === d.id ? '' : d.id)}>{d.name}</Chip>
          ))}
        </div>
      </section>

      <section className="onb-section" aria-labelledby="onb-int">
        <div className="onb-section__heading"><h2 id="onb-int">{t('What are you looking for?')}</h2><span>{t('Select any')}</span></div>
        <div className="onb-chips">
          {INTEREST_OPTIONS.map((o) => <Chip key={o.id} selected={interests.includes(o.id)} onClick={() => toggle(o.id)}>{o.label}</Chip>)}
        </div>
      </section>

      <div className="onb-hint">
        <Icon name="cap" size={33} />
        <p>{t('Class essentials. New discoveries.')}<br />{t('Change your preferences anytime.')}</p>
      </div>
      {error && <p className="rb-field__error" role="alert">{tr(error)}</p>}
      <Button fullWidth loading={saving} onClick={() => { void finish(); }}>Explore books</Button>
    </div>
  );
}
