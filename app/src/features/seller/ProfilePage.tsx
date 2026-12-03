import { useEffect, useRef, useState } from 'react';
import { isVerified, type Listing, type PageDeps, type TradeStatus, type User } from '../../contracts';
import {
  Button, Chip, EmptyState, LanguageSetting, ErrorState, Icon, ListingCard, LoadingState, PageHeader, SelectField, TextField, TRADE_STATUS_META, VERIFICATION_LABEL,
} from '../../ui';
import { Avatar } from '../presentation';
import { COLLEGES, departmentsOf, getDepartment } from '../../reference/nccu';
import { loadPreferences, savePreferences } from '../buyer/preferences';
import { signOutCurrentUser } from '../../app/services';
import { t, tr, tRecord } from '../../i18n';
import { useFavoriteCount } from '../buyer/favorites';

const NAME_MAX = 40;
/** 新帳號在填名字前的暫用名稱；不預填到名字欄 */
const PLACEHOLDER_NAMES = new Set(['New student']);

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; me: User | null; listings: Listing[] };

/**
 * Figma 08 · My profile. Listing data and status changes go through the catalog service.
 * 交易燈號只由這裡（賣家本人）改：available↔reserved、available／reserved→sold；sold 為終態。
 * 只呼叫 catalog.setTradeStatus，UI 不另存第二份狀態。
 */
export function ProfilePage({ services, navigate }: PageDeps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const favoriteCount = useFavoriteCount(load.state === 'done' ? load.me?.id : null);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<'published' | 'drafts'>('published');
  /** 點上方數字後要捲到哪裡（畫面更新後才捲） */
  const [jump, setJump] = useState<{ to: 'listings' | 'sold'; n: number } | null>(null);
  const listRef = useRef<HTMLElement>(null);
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

  // 點了統計數字：切好分頁後捲到書單（已售出→第一本已售出的書，已售出排在最後），並把焦點移過去
  useEffect(() => {
    if (!jump || !listRef.current) return;
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const sold = jump.to === 'sold' ? listRef.current.querySelector<HTMLElement>('.rb-card-listing--sold') : null;
    const target = sold ?? listRef.current;
    target.scrollIntoView?.({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    (sold?.querySelector<HTMLElement>('a') ?? listRef.current.querySelector<HTMLElement>('h2'))?.focus({ preventScroll: true });
  }, [jump]);

  if (load.state === 'loading') return <div className="proto-page"><PageHeader title="My profile" variant="large" /><LoadingState /></div>;
  if (load.state === 'error') return <div className="proto-page"><PageHeader title="My profile" variant="large" /><ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((n) => n + 1)} /></div>;

  const { me, listings } = load;
  if (!me) {
    return (
      <div className="proto-page">
        <PageHeader title="My profile" variant="large" />
        <EmptyState title="You’re signed out" description="Sign in with your NCCU email to see your listings, favorites and messages." actionLabel="Sign in" onAction={() => navigate('/verify?returnTo=%2Fprofile')} />
        <LanguageSetting />
      </div>
    );
  }

  // 已售出的書排到最下面（其餘維持原本順序），方便找還在賣的書
  const published = listings.filter((l) => l.publicationStatus === 'published')
    .sort((a, b) => Number(a.tradeStatus === 'sold') - Number(b.tradeStatus === 'sold'));
  const drafts = listings.filter((l) => l.publicationStatus !== 'published');
  const active = published.filter((l) => l.tradeStatus !== 'sold').length;
  const sold = published.filter((l) => l.tradeStatus === 'sold').length;
  const shown = tab === 'published' ? published : drafts;

  return (
    <div className="proto-page">
      <PageHeader title="My profile" variant="large" />

      <section className="proto-identity" aria-label={t('Identity')}>
        <Avatar name={me.displayName} size={70} />
        <div className="proto-identity__text">
          <p className="proto-identity__name">{me.displayName}</p>
          <p className="proto-identity__badge">{VERIFICATION_LABEL[me.verificationStatus]}</p>
          <p className="proto-hint">{getDepartment(departmentId)?.name ?? t('Department not set')} · NCCU</p>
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
          {savedNote && <p className="proto-hint" role="status"><Icon name="check" size={16} /> {t('Profile saved.')}</p>}
        </div>
      )}
      {!isVerified(me.verificationStatus) && (
        <Button icon="shield" fullWidth onClick={() => navigate('/verify?returnTo=%2Fprofile')}>Verify to sell and chat</Button>
      )}

      <ul className="proto-stats" aria-label={t('Listing stats')}>
        {[
          { n: active, label: 'Active listings', go: () => { setTab('published'); setJump({ to: 'listings', n: Date.now() }); } },
          { n: sold, label: 'Books sold', go: () => { setTab('published'); setJump({ to: 'sold', n: Date.now() }); } },
          { n: drafts.length, label: 'Drafts & unpaid', go: () => { setTab('drafts'); setJump({ to: 'listings', n: Date.now() }); } },
          { n: favoriteCount, label: 'Favorites', go: () => navigate('/favorites') },
        ].map((s) => (
          <li key={s.label}>
            <button type="button" className="proto-stat" onClick={s.go}>
              <strong>{s.n}</strong><span>{t(s.label)}</span>
            </button>
          </li>
        ))}
      </ul>

      <section className="proto-section" aria-labelledby="pf-listings" ref={listRef}>
        <div className="proto-section__heading">
          <h2 id="pf-listings" tabIndex={-1}>{t('My listings')}</h2>
          <Button variant="text" onClick={() => navigate('/sell')}>Sell a book</Button>
        </div>
        <div className="proto-tabs" role="group" aria-label={t('Listing type')}>
          <Chip selected={tab === 'published'} onClick={() => setTab('published')}>{t('Published ({n})', { n: published.length })}</Chip>
          <Chip selected={tab === 'drafts'} onClick={() => setTab('drafts')}>{t('Drafts ({n})', { n: drafts.length })}</Chip>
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
                    <span className="proto-hint">{t(l.publicationStatus === 'pendingPayment' ? 'Waiting for listing fee' : 'Draft · not public')}</span>
                    <Button variant="secondary" onClick={() => navigate(`/sell/${encodeURIComponent(l.id)}/edit`)}>Edit</Button>
                    <Button variant="secondary" onClick={() => navigate(`/sell/${encodeURIComponent(l.id)}/preview`)}>Preview</Button>
                  </>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <ul className="proto-menu" aria-label={t('More')}>
        {[
          { icon: 'heart' as const, label: 'My favorites', path: '/favorites', count: favoriteCount },
          { icon: 'filter' as const, label: 'My preferences', path: '/onboarding/preferences?returnTo=%2Fprofile' },
          { icon: 'chat' as const, label: 'My messages', path: '/messages' },
          { icon: 'book' as const, label: 'Listing fees & payments', path: '/billing' },
          { icon: 'book' as const, label: 'Condition guide', path: '/condition-guide' },
        ].map((m) => (
          <li key={m.path}>
            <a href={m.path} onClick={(e) => { e.preventDefault(); navigate(m.path); }}>
              <Icon name={m.icon} size={22} /> <span>{t(m.label)}</span> {'count' in m && m.count ? <span className="proto-menu__count">{m.count}</span> : null} <Icon name="arrow" size={18} />
            </a>
          </li>
        ))}
      </ul>
      <LanguageSetting />
      <Button variant="secondary" fullWidth loading={signingOut} onClick={() => { void signOut(); }}>Sign out</Button>
      <p className="proto-hint">
        {t(me.verificationStatus === 'nccuVerified'
          ? 'Verified with a code sent to your NCCU Google email. Signing out keeps your books and chats on this device.'
          : 'Demo verification only — not an official NCCU check.')}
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
      if (Array.from(trimmed).length > NAME_MAX) { setNameError(t('Name must be {n} characters or fewer.', { n: NAME_MAX })); return; }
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
      <h2 id="pf-edit">{t('Edit profile')}</h2>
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

const NEXT: Record<TradeStatus, TradeStatus[]> = { available: ['reserved', 'sold'], reserved: ['available', 'sold'], sold: [] };
const ACTION_LABEL: Record<TradeStatus, string> = tRecord({ available: 'Mark available', reserved: 'Mark reserved', sold: 'Mark sold' });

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

  if (listing.tradeStatus === 'sold') return <span className="proto-hint">{t('Sold is final in this MVP.')}</span>;
  return (
    <div className="proto-trade-controls">
      <span className="sr-only">{t('Now: {status}.', { status: TRADE_STATUS_META[listing.tradeStatus].label })}</span>
      {NEXT[listing.tradeStatus].map((s) => (
        <Button key={s} variant={s === 'sold' && confirmSold ? 'primary' : 'secondary'} loading={busy === s} disabled={busy !== null && busy !== s} onClick={() => change(s)}>
          {s === 'sold' && confirmSold ? 'Confirm sold (final)' : ACTION_LABEL[s]}
        </Button>
      ))}
      {confirmSold && <Button variant="text" onClick={() => setConfirmSold(false)}>Cancel</Button>}
      {error && <p className="proto-error" role="alert">{tr(error)}</p>}
    </div>
  );
}
