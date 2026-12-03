import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { isVerified, type ChatPageProps, type Conversation, type Listing, type Message, type User } from '../../contracts';
import { BookCover, Button, Chip, ErrorState, Icon, LoadingState, TradeStatusIndicator, VERIFICATION_LABEL, displayNameOf, formatTwd } from '../../ui';
import { formatStamp } from '../presentation';
import { locale, t, tr } from '../../i18n';
import { markConversationRead } from './unread';

const MAX = 2000;
const QUICK = ['Is it still available?', 'Which chapters have notes?', 'Can we meet on campus?', 'Thanks!'];

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string; code: string }
  | { state: 'done'; me: User | null; convo: Conversation; listing: Listing | null; messages: Message[] };

/**
 * Figma 06 · Buyer–seller chat, backed by the chat service.
 * 右側深棕＝目前使用者（不寫死賣家）；送訊 trim、≤2000 字、失敗保留輸入、防重複送出。
 */
export function ChatPage({ services, navigate, conversationId }: ChatPageProps) {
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
      if (!mr.ok || !convo) { setLoad({ state: 'error', message: mr.ok ? t('Conversation not found.') : mr.error.message, code: mr.ok ? 'NOT_FOUND' : mr.error.code }); return; }
      const lr = await services.catalog.getListing(convo.listingId);
      if (!alive) return;
      setLoad({ state: 'done', me: ur.ok ? ur.data : null, convo, listing: lr.ok ? lr.data : null, messages: mr.data });
    })();
    return () => { alive = false; };
  }, [services, conversationId, reloadKey]);

  // 有新訊息才捲到最下面（自動更新時不打斷正在往上看的人）
  const shownCount = load.state === 'done' ? load.messages.length : -1;
  useEffect(() => { if (shownCount >= 0) endRef.current?.scrollIntoView({ block: 'end' }); }, [shownCount]);
  // 對方的新訊息：每 5 秒、或其他分頁寫入資料時重新讀取（不顯示載入中）
  useEffect(() => {
    const again = () => setReloadKey((n) => n + 1);
    const timer = setInterval(again, 5000);
    window.addEventListener('storage', again);
    return () => { clearInterval(timer); window.removeEventListener('storage', again); };
  }, []);
  // 打開對話就算讀完（含之後自己送出的訊息）
  useEffect(() => {
    if (load.state !== 'done' || !load.me || load.messages.length === 0) return;
    markConversationRead(load.me.id, conversationId, load.messages[load.messages.length - 1].createdAt);
  }, [load, conversationId]);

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
  const textLength = Array.from(trimmed).length;
  const over = textLength > MAX;

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (sending || !trimmed || over) return;
    setSending(true);
    setSendError(undefined);
    const r = await services.chat.sendMessage(conversationId, trimmed);
    setSending(false);
    if (!r.ok) { setSendError(tr(r.error.message)); return; } // 保留輸入
    setText('');
    setLoad((l) => (l.state === 'done' ? { ...l, messages: [...l.messages, r.data] } : l));
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
  }

  const here = `/messages/${encodeURIComponent(conversationId)}`;

  return (
    <div className="proto-page proto-chat">
      <header className="proto-chat-header">
        <button type="button" className="rb-icon-button" aria-label={t('Back to messages')} onClick={() => navigate('/messages')}><Icon name="back" /></button>
        <div className="proto-chat-header__who">
          <p>{otherName}</p>
          <p>{t(iAmBuyer ? 'Seller' : 'Buyer')} · {me ? t('you are {name} ({status})', { name: me.displayName, status: VERIFICATION_LABEL[me.verificationStatus] }) : t('not signed in')}</p>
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
      ) : <p className="rb-unknown">{t('The listing is no longer available.')}</p>}

      {listing?.tradeStatus === 'reserved' && <p className="proto-hint" role="note">{t('Reserved: the seller is holding this book. You can still ask.')}</p>}
      {listing?.tradeStatus === 'sold' && <p className="proto-hint" role="note">{t('Sold: this chat stays open for after-sale questions.')}</p>}
      {!iAmBuyer && listing && (
        <a className="buyer-link" href="/profile" onClick={(e) => { e.preventDefault(); navigate('/profile'); }}>{t('Change trade status in my profile')}</a>
      )}

      {messages.length > 0 && <p className="proto-stamp">{formatStamp(messages[0].createdAt)}</p>}
      <ol className="proto-thread" aria-label={t('Messages')} aria-live="polite">
        {messages.length === 0 && <li className="proto-hint">{t('No messages yet — say hi.')}</li>}
        {messages.map((m) => {
          const mine = m.senderId === me?.id;
          return (
            <li key={m.id} className={`proto-bubble-row proto-bubble-row--${mine ? 'mine' : 'theirs'}`}>
              <p className="proto-bubble">
                <span className="sr-only">{mine ? t('You') : otherName}: </span>{m.text}
                <span className="proto-bubble-time">{new Date(m.createdAt).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
              </p>
            </li>
          );
        })}
        <li ref={endRef} aria-hidden="true" />
      </ol>

      {verified && (
        <div className="proto-quick" role="group" aria-label={t('Quick replies')}>
          {QUICK.map((qr) => <Chip key={qr} selected={false} onClick={() => setText(t(qr))}>{qr}</Chip>)}
        </div>
      )}

      <form className="proto-composer" onSubmit={send}>
        {!verified ? (
          <Button fullWidth icon="shield" onClick={() => navigate(`/verify?returnTo=${encodeURIComponent(here)}`)}>Verify to send messages</Button>
        ) : (
          <>
            {sendError && <p className="proto-error" role="alert">{sendError}</p>}
            <div className="proto-composer__row">
              <label htmlFor="chat-input" className="sr-only">{t('Write a message')}</label>
              <textarea id="chat-input" rows={1} placeholder={t('Write a message…')} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} aria-invalid={over || undefined} />
              <button type="submit" className="proto-send" aria-label={t('Send')} disabled={sending || !trimmed || over}>
                {sending ? <span className="rb-spinner" style={{ color: 'var(--color-brand)' }} /> : <Icon name="send" size={24} />}
              </button>
            </div>
            {(over || textLength > MAX - 200) && (
              <p className="proto-composer__meta"><span className={over ? 'proto-error' : undefined}>{textLength}/{MAX}</span></p>
            )}
          </>
        )}
      </form>
    </div>
  );
}
