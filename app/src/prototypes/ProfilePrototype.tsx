import { useEffect, useState } from 'react';
import { isVerified, type Listing, type PageDeps, type TradeStatus, type User } from '../contracts';
import {
  Button, Chip, EmptyState, ErrorState, Icon, ListingCard, LoadingState, PageHeader, TRADE_STATUS_META, VERIFICATION_LABEL,
} from '../ui';
import { Avatar, PrototypeBanner } from './common';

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

  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    Promise.all([services.auth.getCurrentUser(), services.catalog.getOwnListings()]).then(([ur, lr]) => {
      if (!alive) return;
      if (!lr.ok) { setLoad({ state: 'error', message: lr.error.message, code: lr.error.code }); return; }
      setLoad({ state: 'done', me: ur.ok ? ur.data : null, listings: lr.data });
    });
    return () => { alive = false; };
  }, [services, reloadKey]);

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
        <EmptyState title="No identity selected" description="Choose a demo identity or verify your email." actionLabel="Verify" onAction={() => navigate('/verify?returnTo=%2Fprofile')} />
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
        <div>
          <p className="proto-identity__name">{me.displayName}</p>
          <p className="proto-identity__badge">{VERIFICATION_LABEL[me.verificationStatus]}</p>
          <p className="proto-hint">{me.email} · NCCU campus</p>
        </div>
      </section>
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
      <p className="proto-hint">Demo verification only — not an official NCCU check.</p>
    </div>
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
