import { useEffect, useMemo, useState } from 'react';
import type { Conversation, Listing, Message, PageDeps, User } from '../contracts';
import { Chip, EmptyState, ErrorState, Icon, LoadingState, PageHeader, TRADE_STATUS_META, TextField, formatTwd } from '../ui';
import { Avatar, PrototypeBanner, formatListTime } from './common';

export interface InboxPrototypeProps extends PageDeps { search?: string }

interface Row { convo: Conversation; listing: Listing | null; last: Message | null; role: 'buying' | 'selling'; other: string }
type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; me: User | null; rows: Row[] };
type Filter = 'all' | 'buying' | 'selling';

/** Figma 09 · Messages。正式 InboxPage 由 5 號實作。對方名稱取 Conversation 的選填 displayName（待 5 確認）。 */
export function InboxPrototype({ services, navigate, search = '' }: InboxPrototypeProps) {
  const initialFilter = new URLSearchParams(search).get('filter');
  const [filter, setFilter] = useState<Filter>(initialFilter === 'buying' || initialFilter === 'selling' ? initialFilter : 'all');
  const [q, setQ] = useState('');
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    (async () => {
      const [ur, cr] = await Promise.all([services.auth.getCurrentUser(), services.chat.listConversations()]);
      if (!alive) return;
      if (!cr.ok) { setLoad({ state: 'error', message: cr.error.message, code: cr.error.code }); return; }
      const me = ur.ok ? ur.data : null;
      const rows = await Promise.all(cr.data.map(async (convo): Promise<Row> => {
        const [lr, mr] = await Promise.all([services.catalog.getListing(convo.listingId), services.chat.listMessages(convo.id)]);
        const role = convo.buyerId === me?.id ? 'buying' : 'selling';
        const other = role === 'buying' ? (convo.sellerDisplayName ?? convo.sellerId) : (convo.buyerDisplayName ?? convo.buyerId);
        return { convo, listing: lr.ok ? lr.data : null, last: mr.ok && mr.data.length ? mr.data[mr.data.length - 1] : null, role, other };
      }));
      if (!alive) return;
      rows.sort((a, b) => (b.last?.createdAt ?? b.convo.createdAt).localeCompare(a.last?.createdAt ?? a.convo.createdAt));
      setLoad({ state: 'done', me, rows });
    })();
    return () => { alive = false; };
  }, [services, reloadKey]);

  const visible = useMemo(() => {
    if (load.state !== 'done') return [];
    const needle = q.trim().toLowerCase();
    return load.rows.filter((r) => (filter === 'all' || r.role === filter)
      && (!needle || r.other.toLowerCase().includes(needle) || (r.listing?.title ?? '').toLowerCase().includes(needle) || (r.last?.text ?? '').toLowerCase().includes(needle)));
  }, [load, filter, q]);

  return (
    <div className="proto-page">
      <PrototypeBanner feature="features/chat · InboxPage" />
      <PageHeader title="Messages" variant="large" />
      <TextField label="Search conversations" hideLabel shape="pill" icon="search" placeholder="Search conversations" value={q} onChange={setQ} maxLength={100} />
      <div className="proto-inbox-filters" role="group" aria-label="Filter conversations">
        <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>All chats</Chip>
        <Chip selected={filter === 'buying'} onClick={() => setFilter('buying')}>Buying</Chip>
        <Chip selected={filter === 'selling'} onClick={() => setFilter('selling')}>Selling</Chip>
      </div>
      <p className="proto-caps">Recent conversations</p>

      {load.state === 'loading' && <LoadingState />}
      {load.state === 'error' && <ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((n) => n + 1)} />}
      {load.state === 'done' && visible.length === 0 && (
        <EmptyState
          icon="chat"
          title={load.rows.length === 0 ? 'No conversations yet' : 'No matching conversations'}
          description={load.rows.length === 0 ? 'Find a book and chat with the seller.' : undefined}
          actionLabel="Search books" onAction={() => navigate('/search')}
        />
      )}
      {load.state === 'done' && visible.length > 0 && (
        <ul className="proto-list" style={{ gap: 0 }}>
          {visible.map((r) => {
            const href = `/messages/${encodeURIComponent(r.convo.id)}`;
            const status = r.listing && r.listing.tradeStatus !== 'available' ? ` · ${TRADE_STATUS_META[r.listing.tradeStatus].short}` : '';
            return (
              <li key={r.convo.id}>
                <a className="proto-convo" href={href} onClick={(e) => { e.preventDefault(); navigate(href); }}>
                  <Avatar name={r.other} />
                  <span className="proto-convo__body">
                    <span className="proto-convo__name">{r.other} <span className="sr-only">({r.role})</span></span>
                    <span className="proto-convo__book">
                      {r.listing ? `${r.listing.title} · ${formatTwd(r.listing.priceTwd)}${status}` : 'Listing unavailable'}
                    </span>
                    <span className="proto-convo__last">{r.last ? r.last.text : 'No messages yet'}</span>
                  </span>
                  <span className="proto-convo__time">{formatListTime(r.last?.createdAt ?? r.convo.createdAt)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <p className="proto-trust"><Icon name="shield" size={18} /> Chat with demo-verified students · same-browser demo, not real-time.</p>
    </div>
  );
}
