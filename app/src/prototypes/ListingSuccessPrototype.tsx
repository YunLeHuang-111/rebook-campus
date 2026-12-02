import { useEffect, useState } from 'react';
import type { Listing, ListingSuccessPageProps } from '../contracts';
import { Button, EmptyState, ErrorState, Icon, ListingCard, LoadingState } from '../ui';
import { PrototypeBanner } from './common';

type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; listing: Listing };

/** Figma 10 · Listing published。只在真的 published 時顯示成功，不錯連舊商品。 */
export function ListingSuccessPrototype({ services, navigate, listingId }: ListingSuccessPageProps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => {
    let alive = true;
    services.catalog.getListing(listingId).then((r) => {
      if (!alive) return;
      setLoad(r.ok ? { state: 'done', listing: r.data } : { state: 'error', message: r.error.message, code: r.error.code });
    });
    return () => { alive = false; };
  }, [services, listingId]);

  if (load.state === 'loading') return <div className="proto-page"><LoadingState /></div>;
  if (load.state === 'error') return <div className="proto-page"><ErrorState message={load.message} code={load.code} actionLabel="Back to my profile" onAction={() => navigate('/profile')} /></div>;

  const { listing } = load;
  if (listing.publicationStatus !== 'published') {
    return (
      <div className="proto-page">
        <PrototypeBanner feature="features/seller · ListingSuccessPage" />
        <EmptyState
          icon="info" title="Not published yet"
          description={listing.publicationStatus === 'pendingPayment' ? 'The listing fee has not been confirmed yet.' : 'This is still a draft.'}
          actionLabel="Back to my profile" onAction={() => navigate('/profile')}
        />
      </div>
    );
  }

  return (
    <div className="proto-page proto-success">
      <PrototypeBanner feature="features/seller · ListingSuccessPage" />
      <span className="proto-success__icon"><Icon name="check" size={36} /></span>
      <h1>Your book is listed!</h1>
      <p className="proto-sub">Your listing is ready for the NCCU community.</p>
      <ListingCard as="div" listing={listing} href={`/books/${encodeURIComponent(listing.id)}`} navigate={navigate} />
      <Button fullWidth onClick={() => navigate(`/books/${encodeURIComponent(listing.id)}`)}>View listing</Button>
      <Button fullWidth variant="secondary" onClick={() => navigate('/profile')}>Back to my profile</Button>
    </div>
  );
}
