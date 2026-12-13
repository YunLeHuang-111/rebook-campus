import { useEffect, useRef, useState } from 'react';
import { isVerified, paths, type Listing, type ListingPreviewPageProps, type User } from '../../contracts';
import {
  Button, Card, ChapterConditionList, CourseUseLine, EmptyState, ErrorState, ListingCard, LoadingState, MockNotice, PageHeader, VERIFICATION_LABEL,
} from '../../ui';
import { validateForPublish } from './validation';
import { t, tr } from '../../i18n';
import { ListingProgress } from './ListingProgress';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; listing: Listing; me: User | null };

/**
 * Preview checks the draft, then calls catalog.submitForPayment (draft → pendingPayment),
 * It then navigates to the role 6 listing fee route; this page never creates a fee or marks payment as complete.
 */
export function ListingPreviewPage({ services, navigate, draftId }: ListingPreviewPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string>();
  const inFlight = useRef(false);

  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    Promise.all([services.catalog.getListing(draftId), services.auth.getCurrentUser()]).then(([lr, ur]) => {
      if (!alive) return;
      if (!lr.ok) setLoad({ state: 'error', message: lr.error.message, code: lr.error.code });
      else setLoad({ state: 'done', listing: lr.data, me: ur.ok ? ur.data : null });
    });
    return () => { alive = false; };
  }, [services, draftId, reloadKey]);

  const here = `/sell/${encodeURIComponent(draftId)}/preview`;
  const editAt = (step: 1 | 2 | 3) => `${paths.editDraft(draftId)}?step=${step}`;
  const header = <PageHeader title="Preview listing" onBack={() => navigate(editAt(3))} backLabel="Back to edit" />;

  if (load.state === 'loading') return <div className="proto-page">{header}<LoadingState /></div>;
  if (load.state === 'error') {
    return (
      <div className="proto-page">
        {header}
        {load.code === 'NOT_FOUND'
          ? <EmptyState title="Draft not found" description={load.message} actionLabel="Start a new listing" onAction={() => navigate('/sell')} />
          : <ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((n) => n + 1)} />}
      </div>
    );
  }

  const { listing, me } = load;
  const errors = validateForPublish(listing);

  async function continueToFee() {
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setSubmitError(undefined);
    const r = await services.catalog.submitForPayment(listing.id, listing.revision);
    inFlight.current = false;
    setSubmitting(false);
    if (r.ok) { navigate(paths.sellerFees(listing.id)); return; }
    if (r.error.code === 'UNVERIFIED') { navigate(paths.verify(here)); return; }
    if (r.error.code === 'CONFLICT') { setSubmitError('This draft changed in another tab. Reloaded the latest version — check it and try again.'); setReloadKey((n) => n + 1); return; }
    setSubmitError(`${r.error.message} (${r.error.code})`);
  }
  const problems = [...new Set(Object.values(errors))];
  const verified = isVerified(me?.verificationStatus);
  const published = listing.publicationStatus === 'published';

  return (
    <div className="proto-page">
      {header}
      <ListingProgress current={4} onStep={(step) => navigate(editAt(step))} />
      <p className="proto-sub">{t('This is how buyers will see your book.')} {t('Status:')} <strong>{t(listing.publicationStatus === 'pendingPayment' ? 'Waiting for listing fee' : published ? 'Published' : 'Draft')}</strong> · {t('revision {n}', { n: listing.revision })}</p>

      <ListingCard as="div" listing={listing} href={paths.editDraft(listing.id)} navigate={navigate} />

      <section className="proto-section" aria-labelledby="pv-book-details">
        <h2 id="pv-book-details">{t('Book details')}</h2>
        <dl className="buyer-details">
          <div><dt>{t('Author')}</dt><dd>{listing.author.trim() || t('Not provided')}</dd></div>
          <div><dt>{t('Edition')}</dt><dd>{listing.edition}</dd></div>
        </dl>
      </section>

      <section className="proto-section" aria-labelledby="pv-course">
        <h2 id="pv-course">{t('Teacher & course use')}</h2>
        {listing.courseUses.length === 0
          ? <p className="rb-unknown">{t('No course record yet.')}</p>
          : <ul className="proto-list">{listing.courseUses.map((u) => <li key={u.id}><Card tone="field"><CourseUseLine use={u} variant="full" /></Card></li>)}</ul>}
      </section>

      <section className="proto-section" aria-labelledby="pv-ch">
        <h2 id="pv-ch">{t('Chapter condition')}</h2>
        <ChapterConditionList listing={listing} />
      </section>

      <section className="proto-section" aria-labelledby="pv-about">
        <h2 id="pv-about">{t('About this book')}</h2>
        <p className="buyer-body">{listing.description.trim() || t('No description provided.')}</p>
        <h3 className="proto-subheading">{t('Other defects')}</h3>
        {listing.defects.length
          ? <ul>{listing.defects.map((defect, index) => <li key={index}>{defect}</li>)}</ul>
          : <p>{t('No other defects reported by the seller.')}</p>}
      </section>

      {problems.length > 0 ? (
        <div className="proto-summary-errors" role="alert">
          <p>{t('Not ready to publish yet:')}</p>
          <ul>{problems.slice(0, 8).map((m) => <li key={m}>{tr(m)}</li>)}</ul>
        </div>
      ) : (
        <MockNotice title="Next: listing fee">
          <p>{t('Your book becomes public only after the listing fee is paid. Payment is a classroom simulation — no real charge.')}</p>
        </MockNotice>
      )}

      {!verified && problems.length === 0 && (
        <p className="proto-hint">{me ? `${me.displayName} · ${VERIFICATION_LABEL[me.verificationStatus]}. ` : ''}{t('Verification is required before paying the listing fee. You’ll come back here afterwards.')}</p>
      )}

      <div className="proto-sticky-actions">
        <div className="proto-row-actions">
          <Button variant="secondary" onClick={() => navigate(editAt(3))} disabled={published}>Edit</Button>
          {published ? (
            <Button onClick={() => navigate(`/books/${encodeURIComponent(listing.id)}`)}>View listing</Button>
          ) : !verified ? (
            <Button icon="shield" disabled={problems.length > 0} onClick={() => navigate(`/verify?returnTo=${encodeURIComponent(here)}`)}>Verify to continue</Button>
          ) : (
            <Button disabled={problems.length > 0} loading={submitting} onClick={continueToFee}>
              {t(listing.publicationStatus === 'pendingPayment' ? 'Go to listing fee' : 'Continue to listing fee')}
            </Button>
          )}
        </div>
        {submitError && <p className="proto-error" role="alert">{tr(submitError)}</p>}
      </div>
    </div>
  );
}
