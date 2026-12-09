import { useCallback, useEffect, useRef, useState } from 'react';
import { isVerified, paths, type BookDetailPageProps, type Conversation, type Listing, type User } from '../../contracts';
import {
  Badge, BookCover, Button, Card, ChapterConditionList, CourseUseLine, DISCLOSURE_META, EmptyState, conditionSummary, courseText,
  departmentLabel, formatAcademicTerm, teacherText, ErrorState, Icon, LoadingState, PageHeader, TRADE_STATUS_META,
  TradeStatusIndicator, VERIFICATION_LABEL, displayNameOf, formatTwd,
} from '../../ui';
import { bookPath, chatPath, verifyPath } from './paths';
import { courseUseMatches, hasCourseConditions } from './matching';
import { goBack } from './nav';
import { readLastQuery } from './queryParams';
import { t, tr } from '../../i18n';
import { FavoriteButton } from './FavoriteButton';
import { formatEdition } from '../../edition';
import { LISTING_UPDATED_KEY } from '../seller/ListingFormPage';

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string; code: string }
  | { state: 'done'; listing: Listing; me: User | null; existing: Conversation | null };

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return [...parts[0]].slice(0, 2).join('').toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function BookDetailPage({ services, navigate, listingId }: BookDetailPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [contactError, setContactError] = useState<string>();
  const [contacting, setContacting] = useState(false);
  const inFlight = useRef(false);
  const lastQuery = useState(readLastQuery)[0];
  // 賣家剛改完這本書 → 顯示一次「已更新」
  const [justUpdated] = useState(() => {
    try { const v = sessionStorage.getItem(LISTING_UPDATED_KEY) === listingId; if (v) sessionStorage.removeItem(LISTING_UPDATED_KEY); return v; } catch { return false; }
  });

  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    setContactError(undefined);
    (async () => {
      const [lr, ur] = await Promise.all([services.catalog.getListing(listingId), services.auth.getCurrentUser()]);
      if (!alive) return;
      if (!lr.ok) { setLoad({ state: 'error', message: lr.error.message, code: lr.error.code }); return; }
      const me = ur.ok ? ur.data : null;
      let existing: Conversation | null = null;
      if (me && me.id !== lr.data.sellerId) {
        const cr = await services.chat.listConversations();
        if (!alive) return;
        if (cr.ok) existing = cr.data.find((c) => c.listingId === listingId && c.buyerId === me.id && c.sellerId === lr.data.sellerId) ?? null;
      }
      setLoad({ state: 'done', listing: lr.data, me, existing });
    })();
    return () => { alive = false; };
  }, [services, listingId, reloadKey]);

  const here = bookPath(listingId);

  const contact = useCallback(async () => {
    if (inFlight.current) return; // 防重複點擊
    inFlight.current = true;
    setContacting(true);
    setContactError(undefined);
    const r = await services.chat.getOrCreateConversation(listingId);
    inFlight.current = false;
    setContacting(false);
    if (r.ok) { navigate(chatPath(r.data.id)); return; }
    if (r.error.code === 'UNVERIFIED') { navigate(verifyPath(here)); return; }
    setContactError(r.error.message);
  }, [services, listingId, navigate, here]);

  if (load.state === 'loading') {
    return (
      <div className="buyer-page">
        <PageHeader title="Book details" onBack={() => goBack(navigate, '/search')} />
        <LoadingState label="Loading book…" />
      </div>
    );
  }
  if (load.state === 'error') {
    return (
      <div className="buyer-page">
        <PageHeader title="Book details" onBack={() => goBack(navigate, '/search')} />
        {load.code === 'NOT_FOUND'
          ? <EmptyState title="Listing not found" description={load.message} actionLabel="Back to search" onAction={() => navigate('/search')} />
          : <ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((k) => k + 1)} />}
      </div>
    );
  }

  const { listing, me, existing } = load;
  const isOwn = me?.id === listing.sellerId;
  const verified = isVerified(me?.verificationStatus);
  const seller = displayNameOf(listing.sellerId);
  const status = TRADE_STATUS_META[listing.tradeStatus];
  const queryHasCourse = hasCourseConditions(lastQuery);
  const matchedId = queryHasCourse ? listing.courseUses.find((u) => courseUseMatches(u, lastQuery))?.id : undefined;
  const primaryUse = listing.courseUses.find((u) => u.id === matchedId) ?? listing.courseUses[0];

  const canEdit = isOwn && listing.publicationStatus === 'published' && listing.tradeStatus !== 'sold' && Boolean(services.catalog.updatePublishedListing);
  let primary: { label: string; onClick?: () => void; disabled?: boolean; icon?: 'chat' | 'shield' | 'user' };
  if (isOwn) primary = { label: 'View buyer chat', onClick: () => navigate('/messages?filter=selling'), icon: 'chat' };
  else if (existing) primary = { label: listing.tradeStatus === 'sold' ? 'Open existing chat' : 'Continue chat', onClick: () => navigate(chatPath(existing.id)), icon: 'chat' };
  else if (listing.tradeStatus === 'sold') primary = { label: 'Sold · new chats closed', disabled: true };
  else if (!verified) primary = { label: 'Verify to chat with seller', onClick: () => navigate(verifyPath(here)), icon: 'shield' };
  else primary = { label: listing.tradeStatus === 'reserved' ? 'Ask the seller anyway' : 'Chat with seller', onClick: contact, icon: 'chat' };

  return (
    <div className="buyer-page buyer-detail">
      <PageHeader title="Book details" onBack={() => goBack(navigate, '/search')} />

      {justUpdated && <p className="buyer-updated" role="status"><Icon name="check" size={18} color="currentColor" /> {t('Book details updated.')}</p>}
      {listing.publicationStatus === 'unlisted' && (
        <p className="buyer-updated" role="note"><Icon name="info" size={18} color="currentColor" /> {t('Unlisted · only you can see it. Relist it from My profile.')}</p>
      )}
      <div className="buyer-gallery"><BookCover title={listing.title} coverUrl={listing.coverUrl} size="lg" /></div>

      {/* 詳情主區：交易燈號在左側 */}
      <section className="buyer-summary" aria-label={t('Summary')}>
        <TradeStatusIndicator status={listing.tradeStatus} variant="panel" />
        <div className="buyer-summary__text">
          <h2 className="buyer-summary__title">{listing.title}</h2>
          <p className="buyer-summary__edition">{formatEdition(listing.edition)}{listing.author ? ` · ${listing.author}` : ''}</p>
          <p className="buyer-summary__price">{formatTwd(listing.priceTwd)}</p>
          <p className="buyer-summary__status">{status.label}</p>
        </div>
        {!isOwn && <FavoriteButton listingId={listing.id} userId={me?.id} onNeedSignIn={() => navigate(verifyPath(here))} />}
      </section>

      {listing.tradeStatus !== 'available' && (
        <div className={`buyer-status-note buyer-status-note--${listing.tradeStatus}`} role="note">
          <Icon name={status.icon} size={18} color="currentColor" />
          <p>{status.description}</p>
        </div>
      )}

      {/* Figma「Book details」欄位面板：左標籤、右數值 */}
      <dl className="buyer-details" aria-label={t('Book details')}>
        <div><dt>{t('Author')}</dt><dd className={listing.author.trim() ? undefined : 'buyer-unknown'}>{listing.author.trim() || t('Not provided')}</dd></div>
        <div><dt>{t('Edition')}</dt><dd>{formatEdition(listing.edition)}</dd></div>
        <div><dt>{t('Department')}</dt><dd className={primaryUse?.department?.trim() ? undefined : 'buyer-unknown'}>{departmentLabel(primaryUse?.department)}</dd></div>
        <div><dt>{t('Course')}</dt><dd className={primaryUse?.courseName.trim() ? undefined : 'buyer-unknown'}>{primaryUse ? courseText(primaryUse) : t('Not provided')}</dd></div>
        <div><dt>{t('Teacher')}</dt><dd className={primaryUse?.teacherName.trim() ? undefined : 'buyer-unknown'}>{primaryUse ? teacherText(primaryUse) : t('Not provided')}</dd></div>
        <div><dt>{t('Term')}</dt><dd>{primaryUse ? formatAcademicTerm(primaryUse.academicYear, primaryUse.semester) : <span className="buyer-unknown">{t('Not provided')}</span>}</dd></div>
        <div><dt>{t('Condition')}</dt><dd>{DISCLOSURE_META[listing.chapterDisclosure].label} · {conditionSummary(listing)}</dd></div>
      </dl>
      {listing.courseUses.length > 1 && <p className="buyer-hint">{t(matchedId ? 'Showing the record matching your search. All {n} records are listed below.' : 'Showing the first course record. All {n} records are listed below.', { n: listing.courseUses.length })}</p>}

      <section aria-labelledby="about-heading" className="buyer-section">
        <h2 id="about-heading">{t('About this book')}</h2>
        <p className="buyer-body">{listing.description.trim() || t('No description provided.')}</p>
        <h3 className="buyer-subheading">{t('Other defects')}</h3>
        {listing.defects.length
          ? <ul className="buyer-bullets">{listing.defects.map((d, i) => <li key={i}>{d}</li>)}</ul>
          : <p className="buyer-body">{t('No other defects reported by the seller.')}</p>}
      </section>

      <Card tone="field" padding="sm" className="buyer-seller" as="section" aria-label={t('Seller')}>
        <span className="buyer-avatar" aria-hidden="true">{initials(seller)}</span>
        <div className="buyer-grow">
          <p className="buyer-seller__name">{seller}{isOwn ? ` ${t('(you)')}` : ''}</p>
          {isOwn && (
            <a className="buyer-link" href="/profile" onClick={(e) => { e.preventDefault(); navigate('/profile'); }}>{t('Manage trade status in my profile')}</a>
          )}
          <p className="buyer-hint">{t('NCCU campus pickup · Arrange in chat')}</p>
        </div>
      </Card>

      <section aria-labelledby="course-heading" className="buyer-section">
        <div className="buyer-section__heading">
          <h2 id="course-heading">{t('Course records')}</h2>
          <Badge tone="info">{t(listing.courseUses.length === 1 ? '{n} record' : '{n} records', { n: listing.courseUses.length })}</Badge>
        </div>
        <p className="buyer-hint">{t('Reported by the seller — not an official teacher list. Check your syllabus.')}</p>
        {listing.courseUses.length === 0
          ? <p className="buyer-unknown">{t('No teacher or course provided.')}</p>
          : (
            <ul className="buyer-stack">
              {listing.courseUses.map((u) => (
                <li key={u.id}><Card tone="field"><CourseUseLine use={u} variant="full" matched={u.id === matchedId} /></Card></li>
              ))}
            </ul>
          )}
      </section>

      <section aria-labelledby="condition-heading" className="buyer-section">
        <div className="buyer-section__heading">
          <h2 id="condition-heading">{t('Chapter condition')}</h2>
          <a
            href="/condition-guide"
            className="buyer-link"
            onClick={(e) => { e.preventDefault(); navigate('/condition-guide'); }}
          >{t('How to read this')}</a>
        </div>
        <ChapterConditionList listing={listing} />
      </section>

      <div className="buyer-actions">
        {!isOwn && !verified && listing.tradeStatus !== 'sold' && !existing && (
          <p className="buyer-hint">
            {me ? t('Signed in as {name} · {status}.', { name: me.displayName, status: VERIFICATION_LABEL[me.verificationStatus] }) + ' ' : ''}
            {t('Chatting needs verification. You will come back to this book afterwards.')}
          </p>
        )}
        {contactError && <p className="rb-field__error" role="alert">{tr(contactError)}</p>}
        <div className="buyer-actions__row">
          {canEdit
            ? <Button variant="secondary" icon="pencil" onClick={() => navigate(paths.editDraft(listing.id))}>Edit</Button>
            : <Button variant="secondary" onClick={() => navigate('/condition-guide')}>Guide</Button>}
          <Button
            className="buyer-grow"
            onClick={primary.onClick}
            disabled={primary.disabled}
            loading={contacting}
            icon={primary.icon}
          >{primary.label}</Button>
        </div>
      </div>
    </div>
  );
}
