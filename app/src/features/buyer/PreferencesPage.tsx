import { useEffect, useState } from 'react';
import type { PageDeps, User } from '../../contracts';
import { Badge, Button, Chip, Icon, SelectField, VERIFICATION_LABEL } from '../../ui';
import { COLLEGES, departmentsOf, getDepartment } from '../../reference/nccu';
import { INTEREST_OPTIONS, loadPreferences, savePreferences } from './preferences';

export interface PreferencesPageProps extends PageDeps { returnTo?: string }

/** Figma 02 · Preferences「Make it your bookshelf」。科系改為政大全部科系（先選學院再選系）。 */
export function PreferencesPage({ services, navigate, returnTo }: PreferencesPageProps) {
  const saved = loadPreferences();
  const [me, setMe] = useState<User | null>(null);
  const [college, setCollege] = useState(getDepartment(saved?.departmentId)?.collegeId ?? 'commerce');
  const [department, setDepartment] = useState(saved?.departmentId ?? '');
  const [interests, setInterests] = useState<string[]>(saved?.interests ?? []);
  const [error, setError] = useState<string>();
  const next = returnTo ?? '/';

  useEffect(() => {
    let alive = true;
    services.auth.getCurrentUser().then((r) => { if (alive && r.ok) setMe(r.data); });
    return () => { alive = false; };
  }, [services]);

  function finish() {
    if (!savePreferences({ departmentId: department, interests })) { setError('Could not save preferences in this browser.'); return; }
    navigate(next);
  }

  const toggle = (id: string) => setInterests((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  return (
    <div className="buyer-page onb-page">
      <div className="onb-topbar">
        <button type="button" className="rb-icon-button" aria-label="Back" onClick={() => navigate(next)}><Icon name="back" /></button>
        <Button variant="text" onClick={() => navigate(next)}>Skip for now</Button>
      </div>
      <div className="onb-progress" aria-label="Step 2 of 2"><span /><span /></div>

      <header className="onb-heading">
        <h1>Make it your bookshelf</h1>
        <p>Choose your department and interests. We’ll help you find books for your next class.</p>
      </header>
      {me && (
        <Badge tone={me.verificationStatus === 'demoVerified' ? 'neutral' : 'warning'} icon="shield">
          {VERIFICATION_LABEL[me.verificationStatus]}
        </Badge>
      )}

      <section className="onb-section" aria-labelledby="onb-dept">
        <div className="onb-section__heading"><h2 id="onb-dept">Your department</h2><span>Select one</span></div>
        <SelectField label="College 學院" value={college} onChange={(v) => { setCollege(v); setDepartment(''); }} options={COLLEGES.map((c) => ({ value: c.id, label: c.name }))} />
        <div className="onb-chips" role="radiogroup" aria-label="Department">
          {departmentsOf(college).map((d) => (
            <Chip key={d.id} selected={department === d.id} onClick={() => setDepartment(department === d.id ? '' : d.id)}>{d.name}</Chip>
          ))}
        </div>
      </section>

      <section className="onb-section" aria-labelledby="onb-int">
        <div className="onb-section__heading"><h2 id="onb-int">What are you looking for?</h2><span>Select any</span></div>
        <div className="onb-chips">
          {INTEREST_OPTIONS.map((o) => <Chip key={o.id} selected={interests.includes(o.id)} onClick={() => toggle(o.id)}>{o.label}</Chip>)}
        </div>
      </section>

      <div className="onb-hint">
        <Icon name="cap" size={33} />
        <p>Class essentials. New discoveries.<br />Change your preferences anytime.</p>
      </div>
      {error && <p className="rb-field__error" role="alert">{error}</p>}
      <Button fullWidth onClick={finish}>Explore books</Button>
    </div>
  );
}
