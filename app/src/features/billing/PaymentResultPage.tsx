import { useEffect, useRef, useState } from 'react';
import { paths, type FeeOrder, type Listing, type PaymentResultPageProps } from '../../contracts';
import { Badge, Button, Card, EmptyState, ErrorState, Icon, LoadingState, MockNotice, PageHeader, formatShortId, formatTwd } from '../../ui';
import { t, tr } from '../../i18n';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; order: FeeOrder; listing: Listing };

export function PaymentResultPage({ services, navigate, orderId }: PaymentResultPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const flight = useRef(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    services.billing.getOrder(orderId).then(async (order) => {
      if (!alive) return;
      if (!order.ok) { setLoad({ state: 'error', message: order.error.message, code: order.error.code }); return; }
      const listing = await services.catalog.getListing(order.data.draftId);
      if (!alive) return;
      if (!listing.ok) setLoad({ state: 'error', message: listing.error.message, code: listing.error.code });
      else setLoad({ state: 'done', order: order.data, listing: listing.data });
    });
    return () => { alive = false; };
  }, [services, orderId, reload]);

  async function retryPublish() {
    if (flight.current || load.state !== 'done') return;
    flight.current = true; setBusy(true); setError(undefined);
    const result = await services.catalog.publishPaidDraft(load.order.draftId, load.order.id);
    flight.current = false; setBusy(false);
    if (!result.ok) { setError(`${tr(result.error.message)} (${result.error.code})`); setReload((n) => n + 1); return; }
    navigate(paths.listingSuccess(result.data.id));
  }

  if (load.state === 'loading') return <div className="bill-page"><PageHeader title="Payment result" onBack={() => navigate(paths.billing())} /><LoadingState /></div>;
  if (load.state === 'error') return <div className="bill-page"><PageHeader title="Payment result" onBack={() => navigate(paths.billing())} /><ErrorState message={load.message} code={load.code} actionLabel="Billing history" onAction={() => navigate(paths.billing())} /></div>;
  const { order, listing } = load;
  const published = listing.publicationStatus === 'published';
  const revisionChanged = listing.revision !== order.revision;

  if (order.status === 'succeeded' && published) return (
    <div className="bill-page bill-result">
      <PageHeader title="Payment result" onBack={() => navigate(paths.billing())} />
      <MockNotice title="Classroom payment simulation"><p>{t('All amounts shown are simulated.')}</p></MockNotice>
      <span className="bill-result__icon"><Icon name="check" size={34} /></span>
      <h1 className="bill-title">{t('Listing published')}</h1>
      <p className="bill-lead">{t('Payment succeeded and your book is now visible.')}</p>
      <Card tone="field"><h2 className="bill-book">{listing.title}</h2><p className="bill-muted">{formatTwd(order.amountTwd)} · {t('Order')} <span title={order.id}>{formatShortId(order.id)}</span></p></Card>
      <Button fullWidth onClick={() => navigate(paths.listingSuccess(listing.id))}>View published listing</Button>
      <Button fullWidth variant="secondary" onClick={() => navigate(paths.billing())}>Billing history</Button>
    </div>
  );

  if (order.status === 'succeeded' && !published && !revisionChanged && listing.publicationStatus === 'pendingPayment') return (
    <div className="bill-page bill-result">
      <PageHeader title="Payment result" onBack={() => navigate(paths.billing())} />
      <MockNotice title="Classroom payment simulation"><p>{t('All amounts shown are simulated.')}</p></MockNotice>
      <Badge tone="warning">Paid · publication pending</Badge>
      <h1 className="bill-title">{t('Payment succeeded')}</h1>
      <p className="bill-lead">{t('Your payment is recorded, but the listing has not been published yet. Retry publishing below; this will not create another payment.')}</p>
      <Card tone="field"><h2 className="bill-book">{listing.title}</h2><p className="bill-muted">{formatTwd(order.amountTwd)} · {t('Order')} <span title={order.id}>{formatShortId(order.id)}</span></p></Card>
      {error && <p className="bill-error" role="alert">{error}</p>}
      <Button fullWidth loading={busy} onClick={() => void retryPublish()}>Retry publication</Button>
      <Button fullWidth variant="secondary" onClick={() => navigate(paths.billing())}>Billing history</Button>
    </div>
  );

  if (order.status === 'succeeded' && !published) return (
    <div className="bill-page bill-result">
      <PageHeader title="Payment result" onBack={() => navigate(paths.billing())} />
      <MockNotice title="Classroom payment simulation"><p>{t('All amounts shown are simulated.')}</p></MockNotice>
      <Badge tone="warning">Payment recorded · draft conflict</Badge>
      <h1 className="bill-title">{t('Do not pay again')}</h1>
      <p className="bill-lead">{t('This order paid for revision {paid}, but the draft is now revision {now}. The older order cannot publish the changed draft.', { paid: order.revision, now: listing.revision })}</p>
      <Card tone="field"><h2 className="bill-book">{listing.title}</h2><p className="bill-muted">{t('Paid {amount}', { amount: formatTwd(order.amountTwd) })} · {t('Order')} <span title={order.id}>{formatShortId(order.id)}</span></p></Card>
      <Button fullWidth onClick={() => navigate(paths.profile())}>Go to my profile</Button>
      <Button fullWidth variant="secondary" onClick={() => navigate(paths.billing())}>Billing history</Button>
    </div>
  );

  const failed = order.status === 'failed';
  const cancelled = order.status === 'cancelled';
  return (
    <div className="bill-page bill-result">
      <PageHeader title="Payment result" onBack={() => navigate(paths.billing())} />
      <MockNotice title="Classroom payment simulation"><p>{t('All amounts shown are simulated.')}</p></MockNotice>
      <EmptyState icon={failed ? 'alert' : 'info'} title={failed ? 'Payment failed' : cancelled ? 'Payment cancelled' : order.status === 'pending' ? 'Payment not started' : 'Payment is processing'} description={failed ? 'Your book was not published. You can return to the fee page and try again.' : cancelled ? 'No payment was made and your book is still a draft.' : order.status === 'pending' ? 'This order is waiting for you to continue checkout.' : 'Check billing history again shortly.'} />
      <Card tone="field"><h2 className="bill-book">{listing.title}</h2><p className="bill-muted">{formatTwd(order.amountTwd)} · {t('Order')} <span title={order.id}>{formatShortId(order.id)}</span></p></Card>
      {order.status === 'pending' && <Button fullWidth onClick={() => navigate(paths.checkout(order.id))}>Continue checkout</Button>}
      {(failed || cancelled) && <Button fullWidth onClick={() => navigate(paths.sellerFees(order.draftId))}>Return to listing fee</Button>}
      <Button fullWidth variant="secondary" onClick={() => navigate(paths.billing())}>Billing history</Button>
    </div>
  );
}
