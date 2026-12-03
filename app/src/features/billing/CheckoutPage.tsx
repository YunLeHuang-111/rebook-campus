import { useEffect, useRef, useState } from 'react';
import { paths, type FeeOrder, type Listing, type PaymentOutcome, type CheckoutPageProps } from '../../contracts';
import { Button, Card, ErrorState, LoadingState, MockNotice, PageHeader, formatShortId, formatTwd } from '../../ui';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; order: FeeOrder; listing: Listing };
const OUTCOMES: { outcome: PaymentOutcome; label: string; variant: 'primary' | 'secondary' }[] = [
  { outcome: 'success', label: 'Simulate successful payment', variant: 'primary' },
  { outcome: 'failure', label: 'Simulate payment failure', variant: 'secondary' },
  { outcome: 'cancel', label: 'Cancel payment', variant: 'secondary' },
];

export function CheckoutPage({ services, navigate, orderId }: CheckoutPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const flight = useRef(false);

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
  }, [services, orderId]);

  async function pay(outcome: PaymentOutcome) {
    if (flight.current || load.state !== 'done') return;
    flight.current = true; setBusy(true); setError(undefined);
    const result = await services.billing.simulatePayment(orderId, outcome);
    if (!result.ok) {
      if (result.error.code === 'UNVERIFIED') navigate(paths.verify(paths.checkout(orderId)));
      flight.current = false; setBusy(false); setError(`${result.error.message} (${result.error.code})`); return;
    }
    if (result.data.status === 'succeeded') await services.catalog.publishPaidDraft(result.data.draftId, result.data.id);
    navigate(paths.paymentResult(orderId));
  }

  if (load.state === 'loading') return <div className="bill-page"><PageHeader title="Checkout" onBack={() => navigate('/profile')} /><LoadingState /></div>;
  if (load.state === 'error') return <div className="bill-page"><PageHeader title="Checkout" onBack={() => navigate('/profile')} /><ErrorState title="Can’t open this order" message={load.message} code={load.code} actionLabel="Billing history" onAction={() => navigate(paths.billing())} /></div>;
  const { order, listing } = load;
  const alreadyPaid = order.status === 'succeeded';
  const staleDraft = listing.revision !== order.revision
    || (listing.publicationStatus !== 'pendingPayment' && order.status !== 'succeeded');

  return (
    <div className="bill-page">
      <PageHeader title="Checkout" onBack={() => navigate(staleDraft ? paths.editDraft(order.draftId) : paths.sellerFees(order.draftId))} backLabel={staleDraft ? 'Edit draft' : 'Back to fee'} />
      <h1 className="bill-title">Review your order</h1>
      <Card tone="field">
        <p className="bill-label">Book listing</p><h2 className="bill-book">{listing.title}</h2>
        <p className="bill-muted">Order <span title={order.id}>{formatShortId(order.id)}</span></p>
        <div className="bill-total"><span>Listing fee · TWD</span><strong>{formatTwd(order.amountTwd)}</strong></div>
      </Card>
      <MockNotice title="Classroom payment simulation"><p>Choose a test result below. This does not collect payment details or charge money.</p></MockNotice>
      {error && <p className="bill-error" role="alert">{error}</p>}
      {alreadyPaid ? (
        <>
          <p className="bill-paid" role="status">This order is already paid.</p>
          <Button fullWidth onClick={() => navigate(paths.paymentResult(order.id))}>Continue to publication status</Button>
        </>
      ) : staleDraft ? (
        <>
          <p className="bill-error" role="alert">This order is for revision {order.revision}, but the draft is now revision {listing.revision}. No payment was taken. Review the latest draft and start a new fee order.</p>
          <Button fullWidth onClick={() => navigate(paths.editDraft(order.draftId))}>Review latest draft</Button>
          <Button fullWidth variant="secondary" onClick={() => navigate(paths.billing())}>Billing history</Button>
        </>
      ) : order.status !== 'pending' && order.status !== 'processing' ? (
        <>
          <p className="bill-error">This order has ended. Return to the fee page to start a new order.</p>
          <Button fullWidth onClick={() => navigate(paths.sellerFees(order.draftId))}>Return to listing fee</Button>
        </>
      ) : OUTCOMES.map(({ outcome, label, variant }) => (
        <Button key={outcome} fullWidth variant={variant} loading={busy && outcome === 'success'} disabled={busy} onClick={() => void pay(outcome)}>{label}</Button>
      ))}
      <Button fullWidth variant="text" onClick={() => navigate(paths.billing())}>View billing history</Button>
    </div>
  );
}
