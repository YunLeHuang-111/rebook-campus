import { useEffect, useRef, useState, type FormEvent } from 'react';
import { paths, type FeeOrder, type Listing, type PaymentOutcome, type CheckoutPageProps } from '../../contracts';
import { Button, Card, ErrorState, LoadingState, MockNotice, PageHeader, SelectField, TextField, formatShortId, formatTwd } from '../../ui';
import { t, tr } from '../../i18n';
import { COUNTRIES, EMPTY_CARD, TEST_CARDS, formatCardNumber, formatExpiry, testCardOutcome, validateCard, type CardForm } from './mockCard';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; order: FeeOrder; listing: Listing };

export function CheckoutPage({ services, navigate, orderId }: CheckoutPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const flight = useRef(false);
  // 模擬刷卡表單：只在記憶體，不存、不送出（見 mockCard.ts）
  const [card, setCard] = useState<CardForm>(EMPTY_CARD);
  const [cardErrors, setCardErrors] = useState<Partial<Record<keyof CardForm, string>>>({});
  const setField = <K extends keyof CardForm>(k: K, v: CardForm[K]) => {
    setCard((c) => ({ ...c, [k]: v }));
    setCardErrors((e) => ({ ...e, [k]: undefined }));
  };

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
    setCard(EMPTY_CARD); // 送出後立刻清掉卡片資料
    if (!result.ok) {
      if (result.error.code === 'UNVERIFIED') navigate(paths.verify(paths.checkout(orderId)));
      flight.current = false; setBusy(false); setError(`${tr(result.error.message)} (${result.error.code})`); return;
    }
    if (result.data.status === 'succeeded') await services.catalog.publishPaidDraft(result.data.draftId, result.data.id);
    navigate(paths.paymentResult(orderId));
  }

  function submitCard(e: FormEvent) {
    e.preventDefault();
    const errors = validateCard(card);
    setCardErrors(errors);
    if (Object.keys(errors).length) return;
    void pay(testCardOutcome(card.number) ?? 'failure');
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
      <h1 className="bill-title">{t('Review your order')}</h1>
      <Card tone="field">
        <p className="bill-label">{t('Book listing')}</p><h2 className="bill-book">{listing.title}</h2>
        <p className="bill-muted">{t('Order')} <span title={order.id}>{formatShortId(order.id)}</span></p>
        <div className="bill-total"><span>{t('Listing fee · TWD')}</span><strong>{formatTwd(order.amountTwd)}</strong></div>
      </Card>
      <MockNotice title="Classroom payment simulation">
        <p>{t('Practice form only: never enter a real card. Only the test cards below work. Card details stay on this page, are never saved or sent, and no money is charged.')}</p>
      </MockNotice>
      {error && <p className="bill-error" role="alert">{error}</p>}
      {alreadyPaid ? (
        <>
          <p className="bill-paid" role="status">{t('This order is already paid.')}</p>
          <Button fullWidth onClick={() => navigate(paths.paymentResult(order.id))}>Continue to publication status</Button>
        </>
      ) : staleDraft ? (
        <>
          <p className="bill-error" role="alert">{t('This order is for revision {paid}, but the draft is now revision {now}. No payment was taken. Review the latest draft and start a new fee order.', { paid: order.revision, now: listing.revision })}</p>
          <Button fullWidth onClick={() => navigate(paths.editDraft(order.draftId))}>Review latest draft</Button>
          <Button fullWidth variant="secondary" onClick={() => navigate(paths.billing())}>Billing history</Button>
        </>
      ) : order.status !== 'pending' && order.status !== 'processing' ? (
        <>
          <p className="bill-error">{t('This order has ended. Return to the fee page to start a new order.')}</p>
          <Button fullWidth onClick={() => navigate(paths.sellerFees(order.draftId))}>Return to listing fee</Button>
        </>
      ) : (
        <form className="bill-card-form" onSubmit={submitCard} noValidate aria-labelledby="card-heading" autoComplete="off">
          <h2 id="card-heading" className="bill-section-title">{t('Card details')}</h2>
          <div className="bill-test-cards">
            <p className="bill-label">{t('Test cards')}</p>
            <ul>
              {TEST_CARDS.map((c) => (
                <li key={c.number}>
                  <code>{c.number}</code> <span>{t(c.label)}</span>
                  <Button variant="text" onClick={() => { setField('number', c.number); }}>{t('Use')}</Button>
                </li>
              ))}
            </ul>
            <p className="bill-muted">{t('Any future expiry date (MM/YY) and any 3-digit security code.')}</p>
          </div>
          <TextField label="Name on card" value={card.name} onChange={(v) => setField('name', v)} maxLength={60} error={cardErrors.name} autoComplete="off" />
          <TextField
            label="Card number" value={card.number} onChange={(v) => setField('number', formatCardNumber(v))}
            inputMode="numeric" placeholder="4242 4242 4242 4242" maxLength={19} error={cardErrors.number} autoComplete="off"
          />
          <div className="proto-two">
            <TextField label="Expiry (MM/YY)" value={card.expiry} onChange={(v) => setField('expiry', formatExpiry(v))} inputMode="numeric" placeholder="12/28" maxLength={5} error={cardErrors.expiry} autoComplete="off" />
            <TextField label="Security code" value={card.cvc} onChange={(v) => setField('cvc', v.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" placeholder="123" maxLength={3} error={cardErrors.cvc} autoComplete="off" />
          </div>
          <h2 className="bill-section-title">{t('Billing address')}</h2>
          <TextField label="Address" value={card.address} onChange={(v) => setField('address', v)} maxLength={120} error={cardErrors.address} placeholder="e.g. No. 64, Sec. 2, Zhinan Rd." autoComplete="off" />
          <div className="proto-two">
            <TextField label="City" value={card.city} onChange={(v) => setField('city', v)} maxLength={40} error={cardErrors.city} placeholder="e.g. Taipei" autoComplete="off" />
            <TextField label="Postal code" value={card.postalCode} onChange={(v) => setField('postalCode', v.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} error={cardErrors.postalCode} placeholder="116" autoComplete="off" />
          </div>
          <SelectField label="Country or region" value={card.country} onChange={(v) => setField('country', v)} options={COUNTRIES} error={cardErrors.country} />
          <Button type="submit" fullWidth loading={busy}>{t('Pay {amount} (simulated)', { amount: formatTwd(order.amountTwd) })}</Button>
          <Button fullWidth variant="secondary" disabled={busy} onClick={() => void pay('cancel')}>Cancel payment</Button>
        </form>
      )}
      <Button fullWidth variant="text" onClick={() => navigate(paths.billing())}>View billing history</Button>
    </div>
  );
}
