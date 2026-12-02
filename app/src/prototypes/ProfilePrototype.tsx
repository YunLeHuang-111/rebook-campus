import { useEffect, useState } from 'react';
import { isVerified, type Listing, type PageDeps, type TradeStatus, type User } from '../contracts';
import {
  Button, Chip, EmptyState, ErrorState, Icon, ListingCard, LoadingState, PageHeader, SelectField, TextField, TRADE_STATUS_META, VERIFICATION_LABEL,
} from '../ui';
import { Avatar, PrototypeBanner } from './common';
import { COLLEGES, departmentsOf, getDepartment } from '../reference/nccu';
import { loadPreferences, savePreferences } from '../features/buyer/preferences';
import { signOutCurrentUser } from '../app/services';

const NAME_MAX = 40;
/** 新帳號在填名字前的暫用名稱；不預填到名字欄 */
const PLACEHOLDER_NAMES = new Set(['New student']);

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; me: User | null; listings: Listing[] };

/**
 * Figma 08 · My profile。正式 ProfilePage 由 5 號實作。
 * 交易燈號只由這裡（賣家本人）改：available↔reserved、available／reserved→sold；sold 為終態。
 * 只呼叫 catalog.setTradeStatus，UI 不另存第二份狀態。
 */
export function ProfilePrototype({ services, navigate }: PageDeps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<'published' | 'drafts'>('published');
  const [editing, setEditing] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const [departmentId, setDepartmentId] = useState(loadPreferences()?.departmentId ?? '');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    Promise.all([services.auth.getCurrentUser(), services.catalog.getOwnListings()]).then(([ur, lr]) => {
      if (!alive) return;
      // 已登出（沒有目前身分）→ 顯示登入提示，不把「讀不到我的商品」當成錯誤
      if (ur.ok && !ur.data) { setLoad({ state: 'done', me: null, listings: [] }); return; }
      if (!lr.ok) { setLoad({ state: 'error', message: lr.error.message, code: lr.error.code }); return; }
      setLoad({ state: 'done', me: ur.ok ? ur.data : null, listings: lr.data });
    });
    return () => { alive = false; };
  }, [services, reloadKey]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    await signOutCurrentUser();
    // 整頁重新載入，讓頂端與各頁都換成「未登入」
    window.location.assign('/');
  }

  function replace(updated: Listing) {
    setLoad((l) => (l.state === 'done' ? { ...l, listings: l.listings.map((x) => (x.id === updated.id ? updated : x)) } : l));
  }

  if (load.state === 'loading') return <div className="proto-page"><PageHeader title="My profile" variant="large" /><LoadingState /></div>;
  if (load.state === 'error') return <div className="proto-page"><PageHeader title="My profile" variant="large" /><ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((n) => n + 1)} /></div>;

  const { me, listings } = load;
  if (!me) {
    return (
      <div className="proto-page">
        <PageHeader title="My profile" variant="large" />
        <EmptyState title="You’re signed out" description="Sign in with your NCCU email, or pick a demo identity on the home page." actionLabel="Sign in" onAction={() => navigate('/verify?returnTo=%2Fprofile')} />
      </div>
    );
  }

  const published = listings.filter((l) => l.publicationStatus === 'published');
  const drafts = listings.filter((l) => l.publicationStatus !== 'published');
  const active = published.filter((l) => l.tradeStatus !== 'sold').length;
  const sold = published.filter((l) => l.tradeStatus === 'sold').length;
  const shown = tab === 'published' ? published : drafts;

  return (
    <div className="proto-page">
      <PrototypeBanner feature="features/seller · ProfilePage" />
      <PageHeader title="My profile" variant="large" />

      <section className="proto-identity" aria-label="Identity">
        <Avatar name={me.displayName} size={70} />
        <div className="proto-identity__text">
          <p className="proto-identity__name">{me.displayName}</p>
          <p className="proto-identity__badge">{VERIFICATION_LABEL[me.verificationStatus]}</p>
          <p className="proto-hint">{getDepartment(departmentId)?.name ?? 'Department not set'} · NCCU</p>
          <p className="proto-hint">{me.email}</p>
        </div>
      </section>
      {editing ? (
        <ProfileEditor
          me={me} departmentId={departmentId} services={services}
          onCancel={() => setEditing(false)}
          onSaved={(user, dept) => {
            setLoad((l) => (l.state === 'done' ? { ...l, me: user } : l));
            setDepartmentId(dept);
            setEditing(false);
            setSavedNote(true);
          }}
        />
      ) : (
        <div className="proto-profile-actions">
          <Button variant="secondary" icon="pencil" className="proto-edit-btn" onClick={() => { setSavedNote(false); setEditing(true); }}>Edit profile</Button>
          {savedNote && <p className="proto-hint" role="status"><Icon name="check" size={16} /> Profile saved.</p>}
        </div>
      )}
      {!isVerified(me.verificationStatus) && (
        <Button icon="shield" fullWidth onClick={() => navigate('/verify?returnTo=%2Fprofile')}>Verify to sell and chat</Button>
      )}

      <dl className="proto-stats" aria-label="Listing stats">
        <div><dt className="sr-only">Active listings</dt><dd style={{ margin: 0 }}><strong>{active}</strong><span>Active listings</span></dd></div>
        <div><dt className="sr-only">Books sold</dt><dd style={{ margin: 0 }}><strong>{sold}</strong><span>Books sold</span></dd></div>
        <div><dt className="sr-only">Drafts</dt><dd style={{ margin: 0 }}><strong>{drafts.length}</strong><span>Drafts &amp; unpaid</span></dd></div>
      </dl>

      <section className="proto-section" aria-labelledby="pf-listings">
        <div className="proto-section__heading">
          <h2 id="pf-listings">My listings</h2>
          <Button variant="text" onClick={() => navigate('/sell')}>Sell a book</Button>
        </div>
        <div className="proto-tabs" role="group" aria-label="Listing type">
          <Chip selected={tab === 'published'} onClick={() => setTab('published')}>Published ({published.length})</Chip>
          <Chip selected={tab === 'drafts'} onClick={() => setTab('drafts')}>Drafts ({drafts.length})</Chip>
        </div>
        {shown.length === 0 ? (
          <EmptyState
            title={tab === 'published' ? 'No published books yet' : 'No drafts'}
            actionLabel="Sell a book" onAction={() => navigate('/sell')}
          />
        ) : (
          <ul className="proto-list">
            {shown.map((l) => l.publicationStatus === 'published' ? (
              <ListingCard
                key={l.id} listing={l} href={`/books/${encodeURIComponent(l.id)}`} navigate={navigate}
                footer={<TradeControls listing={l} services={services} onChanged={replace} />}
              />
            ) : (
              <ListingCard
                key={l.id} listing={l} href={`/sell/${encodeURIComponent(l.id)}/preview`} navigate={navigate}
                footer={
                  <>
                    <span className="proto-hint">{l.publicationStatus === 'pendingPayment' ? 'Waiting for listing fee' : 'Draft · not public'}</span>
                    <Button variant="secondary" onClick={() => navigate(`/sell/${encodeURIComponent(l.id)}/edit`)}>Edit</Button>
                    <Button variant="secondary" onClick={() => navigate(`/sell/${encodeURIComponent(l.id)}/preview`)}>Preview</Button>
                  </>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <ul className="proto-menu" aria-label="More">
        {[
          { icon: 'filter' as const, label: 'My preferences', path: '/onboarding/preferences?returnTo=%2Fprofile' },
          { icon: 'chat' as const, label: 'My messages', path: '/messages' },
          { icon: 'book' as const, label: 'Listing fees & payments', path: '/billing' },
          { icon: 'book' as const, label: 'Condition guide', path: '/condition-guide' },
        ].map((m) => (
          <li key={m.path}>
            <a href={m.path} onClick={(e) => { e.preventDefault(); navigate(m.path); }}>
              <Icon name={m.icon} size={22} /> <span>{m.label}</span> <Icon name="arrow" size={18} />
            </a>
          </li>
        ))}
      </ul>
      <Button variant="secondary" fullWidth loading={signingOut} onClick={() => { void signOut(); }}>Sign out</Button>
      <p className="proto-hint">
        {me.verificationStatus === 'nccuVerified'
          ? 'Verified with a code sent to your NCCU Google email. Signing out keeps your books and chats on this device.'
          : 'Demo verification only — not an official NCCU check.'}
      </p>
    </div>
  );
}

/** 編輯個人檔案：名字（auth.updateDisplayName）＋科系（4 號本機偏好，與 Preferences 頁共用） */
function ProfileEditor({ me, departmentId, services, onCancel, onSaved }: {
  me: User; departmentId: string; services: PageDeps['services'];
  onCancel: () => void; onSaved: (user: User, departmentId: string) => void;
}) {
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
    let user = me;
    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (canRename && trimmed !== me.displayName) {
      if (!trimmed) { setNameError('Enter your name so buyers and sellers know who they’re talking to.'); return; }
      if (Array.from(trimmed).length > NAME_MAX) { setNameError(`Name must be ${NAME_MAX} characters or fewer.`); return; }
      if (/^\d{6,}$/.test(trimmed)) { setNameError('Use your name, not your student ID.'); return; }
      setSaving(true);
      const r = await services.auth.updateDisplayName!(trimmed);
      setSaving(false);
      if (!r.ok) { setNameError(r.error.message); return; }
      user = r.data;
    }
    const prefs = loadPreferences();
    if (!savePreferences({ departmentId: dept, interests: prefs?.interests ?? [] })) { setError('Could not save your department in this browser.'); return; }
    onSaved(user, dept);
  }

  return (
    <form className="proto-profile-edit" aria-labelledby="pf-edit" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2 id="pf-edit">Edit profile</h2>
      {canRename ? (
        <TextField
          label="Your name" value={name} onChange={(v) => { setName(v); setNameError(undefined); }} maxLength={NAME_MAX}
          placeholder="e.g. Doris Huang" autoComplete="name" error={nameError} hint="Shown to buyers & sellers. Use your name, not your student ID."
        />
      ) : (
        <p className="proto-hint">Name changes aren’t available yet.</p>
      )}
      <SelectField label="College 學院" value={college} onChange={(v) => { setCollege(v); setDept(''); }} options={COLLEGES.map((c) => ({ value: c.id, label: c.name }))} />
      <SelectField
        label="Department 科系" value={dept} onChange={setDept} placeholder="Not set"
        options={departmentsOf(college).map((d) => ({ value: d.id, label: d.name }))}
      />
      <p className="proto-hint">Email: {me.email} (can’t be changed)</p>
      {error && <p className="proto-error" role="alert">{error}</p>}
      <div className="proto-profile-actions">
        <Button type="submit" loading={saving}>Save</Button>
        <Button variant="text" disabled={saving} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

const NEXT: Record<TradeStatus, TradeStatus[]> = { available: ['reserved', 'sold'], reserved: ['available', 'sold'], sold: [] };
const ACTION_LABEL: Record<TradeStatus, string> = { available: 'Mark available', reserved: 'Mark reserved', sold: 'Mark sold' };

function TradeControls({ listing, services, onChanged }: { listing: Listing; services: PageDeps['services']; onChanged: (l: Listing) => void }) {
  const [busy, setBusy] = useState<TradeStatus | null>(null);
  const [confirmSold, setConfirmSold] = useState(false);
  const [error, setError] = useState<string>();

  async function change(status: TradeStatus) {
    if (busy) return;
    if (status === 'sold' && !confirmSold) { setConfirmSold(true); return; }
    setBusy(status);
    setError(undefined);
    const r = await services.catalog.setTradeStatus(listing.id, status);
    setBusy(null);
    setConfirmSold(false);
    if (r.ok) onChanged(r.data);
    else setError(r.error.message);
  }

  if (listing.tradeStatus === 'sold') return <span className="proto-hint">Sold is final in this MVP.</span>;
  return (
    <div className="proto-trade-controls">
      <span className="sr-only">Now: {TRADE_STATUS_META[listing.tradeStatus].label}.</span>
      {NEXT[listing.tradeStatus].map((s) => (
        <Button key={s} variant={s === 'sold' && confirmSold ? 'primary' : 'secondary'} loading={busy === s} disabled={busy !== null && busy !== s} onClick={() => change(s)}>
          {s === 'sold' && confirmSold ? 'Confirm sold (final)' : ACTION_LABEL[s]}
        </Button>
      ))}
      {confirmSold && <Button variant="text" onClick={() => setConfirmSold(false)}>Cancel</Button>}
      {error && <p className="proto-error" role="alert">{error}</p>}
    </div>
  );
}
