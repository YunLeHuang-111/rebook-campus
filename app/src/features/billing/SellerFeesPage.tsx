import { useEffect, useRef, useState } from 'react';
import { paths, type FeeQuote, type Listing, type PageDeps } from '../../contracts';
import { Button, Card, EmptyState, ErrorState, LoadingState, MockNotice, PageHeader, formatTwd } from '../../ui';
import { t, tr } from '../../i18n';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; listing: Listing; quote: FeeQuote };
type Props = PageDeps & { search?: string };

export function SellerFeesPage({ services, navigate, search = '' }: Props) {
  const draftId = new URLSearchParams(search).get('draftId') ?? '';
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const flight = useRef(false);

  useEffect(() => {
    let alive = true;
    if (!draftId) { setLoad({ state: 'error', message: t('Open this page from a listing preview.'), code: 'NOT_FOUND' }); return () => { alive = false; }; }
    Promise.all([services.catalog.getListing(draftId), services.billing.quoteListingFee(draftId)]).then(([listing, quote]) => {
      if (!alive) return;
      if (!listing.ok) setLoad({ state: 'error', message: listing.error.message, code: listing.error.code });
      else if (!quote.ok) setLoad({ state: 'error', message: quote.error.message, code: quote.error.code });
      else setLoad({ state: 'done', listing: listing.data, quote: quote.data });
    });
    return () => { alive = false; };
  }, [services, draftId]);

  async function continueToCheckout() {
    if (flight.current || load.state !== 'done') return;
    flight.current = true;
    setBusy(true); setError(undefined);
    const order = await services.billing.createOrder(draftId);
    flight.current = false; setBusy(false);
    if (!order.ok) {
      if (order.error.code === 'UNVERIFIED') navigate(paths.verify(paths.sellerFees(draftId)));
      else setError(`${order.error.message} (${order.error.code})`);
      return;
    }
    navigate(order.data.status === 'succeeded' ? paths.paymentResult(order.data.id) : paths.checkout(order.data.id));
  }

  if (load.state === 'loading') return <div className="bill-page"><PageHeader title="Listing fee" onBack={() => navigate('/profile')} /><LoadingState /></div>;
  if (load.state === 'error') return <div className="bill-page"><PageHeader title="Listing fee" onBack={() => navigate('/profile')} /><ErrorState title="Can’t prepare payment" message={load.message} code={load.code} actionLabel="My listings" onAction={() => navigate('/profile')} />{load.code === 'UNVERIFIED' && <Button onClick={() => navigate(paths.verify(paths.sellerFees(draftId)))}>Verify to continue</Button>}</div>;
  if (load.listing.publicationStatus === 'published') return <div className="bill-page"><PageHeader title="Listing fee" onBack={() => navigate('/profile')} /><EmptyState icon="check" title="Already published" description="This book is already visible in the catalog." actionLabel="View my listings" onAction={() => navigate('/profile')} /></div>;

  return (
    <div className="bill-page">
      <PageHeader title="Listing fee" onBack={() => navigate(paths.editDraft(draftId))} backLabel="Back to edit" />
      <h1 className="bill-title">{t('Make your book visible')}</h1>
      <p className="bill-lead">{t('This is a listing fee, separate from the book price. Your book becomes public only after payment succeeds.')}</p>
      <Card tone="field">
        <p className="bill-label">{t('Listing')}</p><h2 className="bill-book">{load.listing.title}</h2>
        <p className="bill-muted">{t('Revision {n} · draft not visible to other students', { n: load.quote.revision })}</p>
      </Card>
      <Card tone="card">
        <p className="bill-label">{t('Demo listing fee')}</p><p className="bill-amount">{formatTwd(load.quote.amountTwd)}</p>
        <p className="bill-muted">{t('Demo rate, amount to be confirmed')} · {load.quote.pricingVersion}</p>
      </Card>
      <section className="bill-includes">
        <h2>{t('What the fee covers')}</h2>
        <ul><li>{t('Publish this book to the ReBook catalog')}</li><li>{t('Show teacher, course, edition and chapter condition details')}</li><li>{t('Let interested students contact you through in-app demo chat')}</li></ul>
      </section>
      <MockNotice title="Mock payment only"><p>{t('The next page has a practice card form. Use a test card — card details are never saved or sent, and no real payment is made.')}</p></MockNotice>
      {error && <p className="bill-error" role="alert">{tr(error)}</p>}
      <Button fullWidth loading={busy} onClick={() => void continueToCheckout()}>{t('Continue to checkout · {amount}', { amount: formatTwd(load.quote.amountTwd) })}</Button>
      <Button fullWidth variant="secondary" onClick={() => navigate(paths.editDraft(draftId))}>Back to edit listing</Button>
    </div>
  );
}
