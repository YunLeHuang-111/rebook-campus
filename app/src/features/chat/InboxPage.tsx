import { useEffect, useMemo, useState } from 'react';
import type { Conversation, Listing, Message, PageDeps, User } from '../../contracts';
import { Chip, EmptyState, ErrorState, Icon, LoadingState, PageHeader, TRADE_STATUS_META, TextField, displayNameOf, formatTwd } from '../../ui';
import { Avatar, formatListTime } from '../presentation';
import { t } from '../../i18n';
import { UNREAD_EVENT, unreadIn } from './unread';

export interface InboxPageProps extends PageDeps { search?: string }

interface Row { convo: Conversation; listing: Listing | null; last: Message | null; role: 'buying' | 'selling'; other: string; unread: number }
type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; me: User | null; rows: Row[] };
type Filter = 'all' | 'buying' | 'selling';

/** Figma 09 · Messages. Conversation participants come from the current user's chat service results. */
export function InboxPage({ services, navigate, search = '' }: InboxPageProps) {
  const initialFilter = new URLSearchParams(search).get('filter');
  const [filter, setFilter] = useState<Filter>(initialFilter === 'buying' || initialFilter === 'selling' ? initialFilter : 'all');
  const [q, setQ] = useState('');
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoad((l) => (l.state === 'done' ? l : { state: 'loading' }));
    (async () => {
      const [ur, cr] = await Promise.all([services.auth.getCurrentUser(), services.chat.listConversations()]);
      if (!alive) return;
      if (!cr.ok) { setLoad({ state: 'error', message: cr.error.message, code: cr.error.code }); return; }
      const me = ur.ok ? ur.data : null;
      const all = await Promise.all(cr.data.map(async (convo): Promise<Row> => {
        const [lr, mr] = await Promise.all([services.catalog.getListing(convo.listingId), services.chat.listMessages(convo.id)]);
        const role = convo.buyerId === me?.id ? 'buying' : 'selling';
        const other = role === 'buying' ? displayNameOf(convo.sellerId) : displayNameOf(convo.buyerId);
        return { convo, listing: lr.ok ? lr.data : null, last: mr.ok && mr.data.length ? mr.data[mr.data.length - 1] : null, role, other, unread: mr.ok ? unreadIn(mr.data, me?.id, convo.id) : 0 };
      }));
      if (!alive) return;
      // 像 LINE：只按「聯絡賣家」但還沒傳訊息的對話不列出（雙方都看不到）
      const rows = all.filter((r) => r.last !== null);
      rows.sort((a, b) => (b.last?.createdAt ?? b.convo.createdAt).localeCompare(a.last?.createdAt ?? a.convo.createdAt));
      setLoad({ state: 'done', me, rows });
    })();
    return () => { alive = false; };
  }, [services, reloadKey]);

  // 其他分頁傳來新訊息或標記已讀時，安靜地重新整理列表
  useEffect(() => {
    const again = () => setReloadKey((n) => n + 1);
    window.addEventListener(UNREAD_EVENT, again);
    window.addEventListener('storage', again);
    return () => { window.removeEventListener(UNREAD_EVENT, again); window.removeEventListener('storage', again); };
  }, []);

  const visible = useMemo(() => {
    if (load.state !== 'done') return [];
    const needle = q.trim().toLowerCase();
    return load.rows.filter((r) => (filter === 'all' || r.role === filter)
      && (!needle || r.other.toLowerCase().includes(needle) || (r.listing?.title ?? '').toLowerCase().includes(needle) || (r.last?.text ?? '').toLowerCase().includes(needle)));
  }, [load, filter, q]);

  return (
    <div className="proto-page">
      <PageHeader title="Messages" variant="large" />
      <TextField label="Search conversations" hideLabel shape="pill" icon="search" placeholder="Search conversations" value={q} onChange={setQ} maxLength={100} />
      <div className="proto-inbox-filters" role="group" aria-label={t('Filter conversations')}>
        <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>All chats</Chip>
        <Chip selected={filter === 'buying'} onClick={() => setFilter('buying')}>Buying</Chip>
        <Chip selected={filter === 'selling'} onClick={() => setFilter('selling')}>Selling</Chip>
      </div>
      <p className="proto-caps">
        {t('Recent conversations')}
        {load.state === 'done' && load.rows.some((r) => r.unread > 0) && <> · {t('{n} unread', { n: load.rows.reduce((a, r) => a + r.unread, 0) })}</>}
      </p>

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
                <a className={`proto-convo${r.unread > 0 ? ' proto-convo--unread' : ''}`} href={href} onClick={(e) => { e.preventDefault(); navigate(href); }}>
                  <Avatar name={r.other} />
                  <span className="proto-convo__body">
                    <span className="proto-convo__name">{r.other} <span className="sr-only">({t(r.role === 'buying' ? 'Buying' : 'Selling')})</span></span>
                    <span className="proto-convo__book">
                      {r.listing ? `${r.listing.title} · ${formatTwd(r.listing.priceTwd)}${status}` : t('Listing unavailable')}
                    </span>
                    <span className="proto-convo__last">{r.last ? r.last.text : t('No messages yet')}</span>
                  </span>
                  <span className="proto-convo__meta">
                    <span className="proto-convo__time">{formatListTime(r.last?.createdAt ?? r.convo.createdAt)}</span>
                    {r.unread > 0 && (
                      <span className="rb-count-badge">
                        <span aria-hidden="true">{r.unread > 99 ? '99+' : r.unread}</span>
                        <span className="sr-only">{t('{n} unread', { n: r.unread })}</span>
                      </span>
                    )}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <p className="proto-trust"><Icon name="shield" size={18} /> {t('Chat with verified NCCU students.')}</p>
    </div>
  );
}
