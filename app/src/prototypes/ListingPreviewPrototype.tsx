import { useEffect, useRef, useState } from 'react';
import { isVerified, paths, type Listing, type ListingPreviewPageProps, type User } from '../contracts';
import {
  Button, Card, ChapterConditionList, CourseUseLine, EmptyState, ErrorState, ListingCard, LoadingState, MockNotice, PageHeader, VERIFICATION_LABEL,
} from '../ui';
import { PrototypeBanner } from './common';
import { validateForPublish } from './validation';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; listing: Listing; me: User | null };

/**
 * 刊登預覽原型：先檢查，確認後呼叫 5 號 catalog.submitForPayment(draftId, revision)（草稿 → pendingPayment），
 * 再導向 6 號的上架費頁 paths.sellerFees(draftId)；不自行產生金額或視為已付款。
 */
export function ListingPreviewPrototype({ services, navigate, draftId }: ListingPreviewPageProps) {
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
  const header = <PageHeader title="Preview listing" onBack={() => navigate(paths.editDraft(draftId))} backLabel="Back to edit" />;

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
      <PrototypeBanner feature="features/seller · ListingPreviewPage" />
      {header}
      <p className="proto-sub">This is how buyers will see your book. Status: <strong>{listing.publicationStatus === 'pendingPayment' ? 'Waiting for listing fee' : published ? 'Published' : 'Draft'}</strong> · revision {listing.revision}</p>

      <ListingCard as="div" listing={listing} href={paths.editDraft(listing.id)} navigate={navigate} />

      <section className="proto-section" aria-labelledby="pv-course">
        <h2 id="pv-course">Teacher &amp; course use</h2>
        {listing.courseUses.length === 0
          ? <p className="rb-unknown">No course record yet.</p>
          : <ul className="proto-list">{listing.courseUses.map((u) => <li key={u.id}><Card tone="field"><CourseUseLine use={u} variant="full" /></Card></li>)}</ul>}
      </section>

      <section className="proto-section" aria-labelledby="pv-ch">
        <h2 id="pv-ch">Chapter condition</h2>
        <ChapterConditionList listing={listing} />
      </section>

      {problems.length > 0 ? (
        <div className="proto-summary-errors" role="alert">
          <p>Not ready to publish yet:</p>
          <ul>{problems.slice(0, 8).map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      ) : (
        <MockNotice title="Next: listing fee (role 6)">
          <p>Your book becomes public only after the listing fee is paid. Payment is a classroom simulation — no real charge.</p>
        </MockNotice>
      )}

      {!verified && problems.length === 0 && (
        <p className="proto-hint">{me ? `${me.displayName} · ${VERIFICATION_LABEL[me.verificationStatus]}. ` : ''}Demo verification is required before paying the listing fee. You’ll come back here afterwards.</p>
      )}

      <div className="proto-sticky-actions">
        <div className="proto-row-actions">
          <Button variant="secondary" onClick={() => navigate(paths.editDraft(listing.id))} disabled={published}>Edit</Button>
          {published ? (
            <Button onClick={() => navigate(`/books/${encodeURIComponent(listing.id)}`)}>View listing</Button>
          ) : !verified ? (
            <Button icon="shield" disabled={problems.length > 0} onClick={() => navigate(`/verify?returnTo=${encodeURIComponent(here)}`)}>Verify to continue</Button>
          ) : (
            <Button disabled={problems.length > 0} loading={submitting} onClick={continueToFee}>
              {listing.publicationStatus === 'pendingPayment' ? 'Go to listing fee' : 'Continue to listing fee'}
            </Button>
          )}
        </div>
        {submitError && <p className="proto-error" role="alert">{submitError}</p>}
      </div>
    </div>
  );
}
