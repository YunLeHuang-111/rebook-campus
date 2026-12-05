import { useEffect, useRef, useState } from 'react';
import { isVerified, type Listing, type PageDeps, type TradeStatus, type User } from '../../contracts';
import {
  Button, Chip, EmptyState, LanguageSetting, ErrorState, Icon, ListingCard, LoadingState, PageHeader, TRADE_STATUS_META, VERIFICATION_LABEL,
} from '../../ui';
import { Avatar } from '../presentation';
import { getDepartment } from '../../reference/nccu';
import { loadPreferences } from '../buyer/preferences';
import { PROFILE_SAVED_KEY } from './ProfileEditPage';
import { signOutCurrentUser } from '../../app/services';
import { t, tr, tRecord } from '../../i18n';
import { useFavoriteCount } from '../buyer/favorites';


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
  const [tab, setTab] = useState<'published' | 'drafts' | 'unlisted'>('published');
  /** 點上方數字後要捲到哪裡（畫面更新後才捲） */
  const [jump, setJump] = useState<{ to: 'listings' | 'sold'; n: number } | null>(null);
  const listRef = useRef<HTMLElement>(null);
  // 從「編輯個人檔案」頁存好回來 → 顯示一次「已儲存」
  const [savedNote] = useState(() => {
    try { const v = sessionStorage.getItem(PROFILE_SAVED_KEY) === '1'; sessionStorage.removeItem(PROFILE_SAVED_KEY); return v; } catch { return false; }
  });
  const departmentId = loadPreferences()?.departmentId ?? '';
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
  const drafts = listings.filter((l) => l.publicationStatus === 'draft' || l.publicationStatus === 'pendingPayment');
  const unlisted = listings.filter((l) => l.publicationStatus === 'unlisted');
  const active = published.filter((l) => l.tradeStatus !== 'sold').length;
  const sold = listings.filter((l) => l.tradeStatus === 'sold' && (l.publicationStatus === 'published' || l.publicationStatus === 'unlisted')).length;
  // 已下架分頁只在有書時出現；最後一本重新上架後回到已發布
  const currentTab = tab === 'unlisted' && unlisted.length === 0 ? 'published' : tab;
  const shown = currentTab === 'published' ? published : currentTab === 'drafts' ? drafts : unlisted;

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
      <div className="proto-profile-actions">
        <Button variant="secondary" icon="pencil" className="proto-edit-btn" onClick={() => navigate('/profile/edit')}>Edit profile</Button>
        {savedNote && <p className="proto-hint" role="status"><Icon name="check" size={16} /> {t('Profile saved.')}</p>}
      </div>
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
          <Chip selected={currentTab === 'published'} onClick={() => setTab('published')}>{t('Published ({n})', { n: published.length })}</Chip>
          <Chip selected={currentTab === 'drafts'} onClick={() => setTab('drafts')}>{t('Drafts ({n})', { n: drafts.length })}</Chip>
          {unlisted.length > 0 && <Chip selected={currentTab === 'unlisted'} onClick={() => setTab('unlisted')}>{t('Unlisted ({n})', { n: unlisted.length })}</Chip>}
        </div>
        {shown.length === 0 ? (
          <EmptyState
            title={currentTab === 'published' ? 'No published books yet' : 'No drafts'}
            actionLabel="Sell a book" onAction={() => navigate('/sell')}
          />
        ) : (
          <ul className="proto-list">
            {shown.map((l) => l.publicationStatus === 'published' ? (
              <ListingCard
                key={l.id} listing={l} href={`/books/${encodeURIComponent(l.id)}`} navigate={navigate}
                footer={<TradeControls listing={l} services={services} onChanged={replace} onEdit={() => navigate(`/sell/${encodeURIComponent(l.id)}/edit`)} />}
              />
            ) : l.publicationStatus === 'unlisted' ? (
              <ListingCard
                key={l.id} listing={l} href={`/books/${encodeURIComponent(l.id)}`} navigate={navigate}
                footer={<RelistControl listing={l} services={services} onChanged={replace} />}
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

const NEXT: Record<TradeStatus, TradeStatus[]> = { available: ['reserved', 'sold'], reserved: ['available', 'sold'], sold: [] };
const ACTION_LABEL: Record<TradeStatus, string> = tRecord({ available: 'Mark available', reserved: 'Mark reserved', sold: 'Mark sold' });

function TradeControls({ listing, services, onChanged, onEdit }: { listing: Listing; services: PageDeps['services']; onChanged: (l: Listing) => void; onEdit: () => void }) {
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

  if (listing.tradeStatus === 'sold') {
    return (
      <div className="proto-trade-controls">
        <span className="proto-hint">{t('Sold is final in this MVP.')}</span>
        <UnlistControl listing={listing} services={services} onChanged={onChanged} />
      </div>
    );
  }
  return (
    <div className="proto-trade-controls">
      <span className="sr-only">{t('Now: {status}.', { status: TRADE_STATUS_META[listing.tradeStatus].label })}</span>
      {NEXT[listing.tradeStatus].map((s) => (
        <Button key={s} variant={s === 'sold' && confirmSold ? 'primary' : 'secondary'} loading={busy === s} disabled={busy !== null && busy !== s} onClick={() => change(s)}>
          {s === 'sold' && confirmSold ? 'Confirm sold (final)' : ACTION_LABEL[s]}
        </Button>
      ))}
      {confirmSold && <Button variant="text" onClick={() => setConfirmSold(false)}>Cancel</Button>}
      {!confirmSold && services.catalog.updatePublishedListing && (
        <Button variant="text" icon="pencil" disabled={busy !== null} onClick={onEdit}>Edit book</Button>
      )}
      {!confirmSold && <UnlistControl listing={listing} services={services} onChanged={onChanged} />}
      {error && <p className="proto-error" role="alert">{tr(error)}</p>}
    </div>
  );
}

/** 下架：按一次出現確認，再按才下架（可重新上架，所以不用像「已售出」那樣警告是終態） */
function UnlistControl({ listing, services, onChanged }: { listing: Listing; services: PageDeps['services']; onChanged: (l: Listing) => void }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  if (!services.catalog.unlistListing) return null;

  async function unlist() {
    if (busy || !services.catalog.unlistListing) return;
    setBusy(true); setError(undefined);
    const r = await services.catalog.unlistListing(listing.id);
    setBusy(false);
    if (r.ok) { setConfirm(false); onChanged(r.data); } else setError(r.error.message);
  }

  if (!confirm) return <Button variant="text" icon="close" onClick={() => setConfirm(true)}>Unlist</Button>;
  return (
    <div className="proto-unlist-confirm" role="group" aria-label={t('Unlist this book?')}>
      <p className="proto-hint">{t('Unlisted books disappear from search and can’t be opened by others. Chats stay. You can relist it later for free.')}</p>
      <div className="proto-trade-controls">
        <Button loading={busy} onClick={unlist}>Confirm unlist</Button>
        <Button variant="text" disabled={busy} onClick={() => setConfirm(false)}>Cancel</Button>
      </div>
      {error && <p className="proto-error" role="alert">{tr(error)}</p>}
    </div>
  );
}

function RelistControl({ listing, services, onChanged }: { listing: Listing; services: PageDeps['services']; onChanged: (l: Listing) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function relist() {
    if (busy || !services.catalog.relistListing) return;
    setBusy(true); setError(undefined);
    const r = await services.catalog.relistListing(listing.id);
    setBusy(false);
    if (r.ok) onChanged(r.data); else setError(r.error.message);
  }
  return (
    <>
      <span className="proto-hint">{t('Unlisted · only you can see it')}</span>
      {services.catalog.relistListing && <Button variant="secondary" loading={busy} onClick={relist}>Relist</Button>}
      {error && <p className="proto-error" role="alert">{tr(error)}</p>}
    </>
  );
}
