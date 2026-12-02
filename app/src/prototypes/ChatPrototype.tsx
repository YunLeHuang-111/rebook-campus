import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { isVerified, type ChatPageProps, type Conversation, type Listing, type Message, type User } from '../contracts';
import { BookCover, Button, Chip, ErrorState, Icon, LoadingState, TradeStatusIndicator, VERIFICATION_LABEL, displayNameOf, formatTwd } from '../ui';
import { PrototypeBanner, formatStamp } from './common';

const MAX = 2000;
const QUICK = ['Is it still available?', 'Which chapters have notes?', 'Can we meet on campus?', 'Thanks!'];

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string; code: string }
  | { state: 'done'; me: User | null; convo: Conversation; listing: Listing | null; messages: Message[] };

/**
 * Figma 06 · Buyer–seller chat。正式 ChatPage 由 5 號實作。
 * 右側深棕＝目前使用者（不寫死賣家）；送訊 trim、≤2000 字、失敗保留輸入、防重複送出。
 */
export function ChatPrototype({ services, navigate, conversationId }: ChatPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string>();
  const [reloadKey, setReloadKey] = useState(0);
  const endRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [ur, cr, mr] = await Promise.all([services.auth.getCurrentUser(), services.chat.listConversations(), services.chat.listMessages(conversationId)]);
      if (!alive) return;
      const convo = cr.ok ? cr.data.find((c) => c.id === conversationId) : undefined;
      if (!mr.ok || !convo) { setLoad({ state: 'error', message: mr.ok ? 'Conversation not found.' : mr.error.message, code: mr.ok ? 'NOT_FOUND' : mr.error.code }); return; }
      const lr = await services.catalog.getListing(convo.listingId);
      if (!alive) return;
      setLoad({ state: 'done', me: ur.ok ? ur.data : null, convo, listing: lr.ok ? lr.data : null, messages: mr.data });
    })();
    return () => { alive = false; };
  }, [services, conversationId, reloadKey]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [load]);

  if (load.state === 'loading') return <div className="proto-page"><LoadingState label="Loading chat…" /></div>;
  if (load.state === 'error') {
    return (
      <div className="proto-page">
        <ErrorState title="Can’t open this chat" message={load.message} code={load.code} actionLabel="Back to messages" onAction={() => navigate('/messages')} />
      </div>
    );
  }

  const { me, convo, listing, messages } = load;
  const iAmBuyer = convo.buyerId === me?.id;
  const otherName = iAmBuyer ? displayNameOf(convo.sellerId) : displayNameOf(convo.buyerId);
  const verified = isVerified(me?.verificationStatus);
  const trimmed = text.trim();
  const over = trimmed.length > MAX;

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (sending || !trimmed || over) return;
    setSending(true);
    setSendError(undefined);
    const r = await services.chat.sendMessage(conversationId, trimmed);
    setSending(false);
    if (!r.ok) { setSendError(r.error.message); return; } // 保留輸入
    setText('');
    setLoad((l) => (l.state === 'done' ? { ...l, messages: [...l.messages, r.data] } : l));
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
  }

  const here = `/messages/${encodeURIComponent(conversationId)}`;

  return (
    <div className="proto-page proto-chat">
      <PrototypeBanner feature="features/chat · ChatPage" />
      <header className="proto-chat-header">
        <button type="button" className="rb-icon-button" aria-label="Back to messages" onClick={() => navigate('/messages')}><Icon name="back" /></button>
        <div className="proto-chat-header__who">
          <p>{otherName}</p>
          <p>{iAmBuyer ? 'Seller' : 'Buyer'} · you are {me ? `${me.displayName} (${VERIFICATION_LABEL[me.verificationStatus]})` : 'not signed in'}</p>
        </div>
      </header>

      {listing ? (
        <a className="proto-linked" href={`/books/${encodeURIComponent(listing.id)}`} onClick={(e) => { e.preventDefault(); navigate(`/books/${encodeURIComponent(listing.id)}`); }}>
          <BookCover title={listing.title} coverUrl={listing.coverUrl} size="sm" />
          <span className="proto-linked__info">
            <strong>{listing.title}</strong>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="proto-hint">{formatTwd(listing.priceTwd)}</span>
              <TradeStatusIndicator status={listing.tradeStatus} variant="inline" />
            </span>
          </span>
          <Icon name="arrow" size={19} />
        </a>
      ) : <p className="rb-unknown">The listing is no longer available.</p>}

      {listing?.tradeStatus === 'reserved' && <p className="proto-hint" role="note">Reserved: the seller is holding this book. You can still ask.</p>}
      {listing?.tradeStatus === 'sold' && <p className="proto-hint" role="note">Sold: this chat stays open for after-sale questions.</p>}
      {!iAmBuyer && listing && (
        <a className="buyer-link" href="/profile" onClick={(e) => { e.preventDefault(); navigate('/profile'); }}>Change trade status in my profile</a>
      )}

      {messages.length > 0 && <p className="proto-stamp">{formatStamp(messages[0].createdAt)}</p>}
      <ol className="proto-thread" aria-label="Messages" aria-live="polite">
        {messages.length === 0 && <li className="proto-hint">No messages yet — say hi.</li>}
        {messages.map((m) => {
          const mine = m.senderId === me?.id;
          return (
            <li key={m.id} className={`proto-bubble-row proto-bubble-row--${mine ? 'mine' : 'theirs'}`}>
              <p className="proto-bubble">
                <span className="sr-only">{mine ? 'You' : otherName}: </span>{m.text}
                <span className="proto-bubble-time">{new Date(m.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
              </p>
            </li>
          );
        })}
        <li ref={endRef} aria-hidden="true" />
      </ol>

      {verified && (
        <div className="proto-quick" role="group" aria-label="Quick replies">
          {QUICK.map((qr) => <Chip key={qr} selected={false} onClick={() => setText(qr)}>{qr}</Chip>)}
        </div>
      )}

      <form className="proto-composer" onSubmit={send}>
        {!verified ? (
          <Button fullWidth icon="shield" onClick={() => navigate(`/verify?returnTo=${encodeURIComponent(here)}`)}>Verify to send messages</Button>
        ) : (
          <>
            {sendError && <p className="proto-error" role="alert">{sendError}</p>}
            <div className="proto-composer__row">
              <label htmlFor="chat-input" className="sr-only">Write a message</label>
              <textarea id="chat-input" rows={1} placeholder="Write a message…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} aria-invalid={over || undefined} />
              <button type="submit" className="proto-send" aria-label="Send" disabled={sending || !trimmed || over}>
                {sending ? <span className="rb-spinner" style={{ color: 'var(--color-brand)' }} /> : <Icon name="send" size={24} />}
              </button>
            </div>
            {(over || text.length > MAX - 200) && (
              <p className="proto-composer__meta"><span className={over ? 'proto-error' : undefined}>{trimmed.length}/{MAX}</span></p>
            )}
          </>
        )}
      </form>
      <PrototypeNote onRetry={() => setReloadKey((n) => n + 1)} />
    </div>
  );
}

function PrototypeNote({ onRetry }: { onRetry: () => void }) {
  return (
    <p className="proto-hint">
      Same-browser demo: switch demo identity on Home to reply as the other person, then{' '}
      <button type="button" className="rb-button rb-button--text" onClick={onRetry} style={{ display: 'inline', minHeight: 0, padding: 0 }}>refresh</button>.
    </p>
  );
}
