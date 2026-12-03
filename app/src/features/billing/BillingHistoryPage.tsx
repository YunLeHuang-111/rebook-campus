import { useEffect, useState } from 'react';
import { paths, type FeeOrder, type Listing, type BillingHistoryPageProps } from '../../contracts';
import { Badge, Button, Card, EmptyState, ErrorState, LoadingState, PageHeader, formatShortId, formatTwd } from '../../ui';
import { locale, t } from '../../i18n';

type Row = { order: FeeOrder; listing: Listing | null };
type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; rows: Row[] };
/** label 是英文原文，Badge 顯示時自動翻譯 */
const STATUS: Record<FeeOrder['status'], { label: string; tone: 'neutral' | 'warning' | 'success' | 'danger' }> = {
  pending: { label: 'Pending', tone: 'warning' },
  processing: { label: 'Processing', tone: 'warning' },
  succeeded: { label: 'Succeeded', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

export function BillingHistoryPage({ services, navigate }: BillingHistoryPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let alive = true;
    services.billing.listOwnOrders().then(async (orders) => {
      if (!alive) return;
      if (!orders.ok) { setLoad({ state: 'error', message: orders.error.message, code: orders.error.code }); return; }
      const rows = await Promise.all(orders.data.map(async (order) => {
        const listing = await services.catalog.getListing(order.draftId);
        return { order, listing: listing.ok ? listing.data : null };
      }));
      if (alive) setLoad({ state: 'done', rows });
    });
    return () => { alive = false; };
  }, [services, reload]);

  return (
    <div className="bill-page">
      <PageHeader title="Billing history" onBack={() => navigate('/profile')} />
      {load.state === 'loading' && <LoadingState />}
      {load.state === 'error' && <ErrorState message={load.message} code={load.code} onAction={() => setReload((n) => n + 1)} />}
      {load.state === 'done' && load.rows.length === 0 && <EmptyState icon="book" title="No listing fee orders yet" description="Your listing fee receipts will appear here." actionLabel="My profile" onAction={() => navigate('/profile')} />}
      {load.state === 'done' && load.rows.length > 0 && (
        <ul className="bill-orders">
          {load.rows.map(({ order, listing }) => (
            <li key={order.id}>
              <Card tone="field">
                <div className="bill-order__top"><Badge tone={STATUS[order.status].tone}>{STATUS[order.status].label}</Badge><time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleDateString(locale())}</time></div>
                <h2 className="bill-book">{listing?.title ?? t('Listing unavailable')}</h2>
                <p className="bill-muted">{formatTwd(order.amountTwd)} · {order.currency} · {t('Order')} <span title={order.id}>{formatShortId(order.id)}</span></p>
                <Button variant="secondary" fullWidth onClick={() => navigate(paths.paymentResult(order.id))}>View payment result</Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
