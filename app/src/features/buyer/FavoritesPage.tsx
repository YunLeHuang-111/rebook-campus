import { useEffect, useState } from 'react';
import type { Listing, PageDeps, User } from '../../contracts';
import { Button, EmptyState, ErrorState, ListingCard, LoadingState, PageHeader } from '../../ui';
import { t } from '../../i18n';
import { bookPath, verifyPath } from './paths';
import { goBack } from './nav';
import { loadFavorites, removeFavorite, FAVORITES_EVENT } from './favorites';

type Row = { listingId: string; listing: Listing | null };
type Load = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; me: User | null; rows: Row[] };

/** 我的收藏（從「我的頁面」進入）。已下架或讀不到的書仍列出，讓使用者自己移除。 */
export function FavoritesPage({ services, navigate }: PageDeps) {
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const ur = await services.auth.getCurrentUser();
      if (!alive) return;
      if (!ur.ok) { setLoad({ state: 'error', message: ur.error.message, code: ur.error.code }); return; }
      const me = ur.data;
      const favs = loadFavorites(me?.id);
      const rows = await Promise.all(favs.map(async (f): Promise<Row> => {
        const r = await services.catalog.getListing(f.listingId);
        return { listingId: f.listingId, listing: r.ok && r.data.publicationStatus === 'published' ? r.data : null };
      }));
      if (alive) setLoad({ state: 'done', me, rows });
    })();
    return () => { alive = false; };
  }, [services, reloadKey]);

  useEffect(() => {
    const again = () => setReloadKey((n) => n + 1);
    window.addEventListener(FAVORITES_EVENT, again);
    return () => window.removeEventListener(FAVORITES_EVENT, again);
  }, []);

  const header = <PageHeader title="My favorites" onBack={() => goBack(navigate, '/profile')} backLabel="Back to my profile" />;
  if (load.state === 'loading') return <div className="buyer-page">{header}<LoadingState /></div>;
  if (load.state === 'error') return <div className="buyer-page">{header}<ErrorState message={load.message} code={load.code} onAction={() => setReloadKey((n) => n + 1)} /></div>;
  if (!load.me) {
    return (
      <div className="buyer-page">{header}
        <EmptyState icon="heart" title="Sign in to see your favorites" description="Favorites are saved for your account in this browser." actionLabel="Sign in" onAction={() => navigate(verifyPath('/favorites'))} />
      </div>
    );
  }
  const me = load.me;
  return (
    <div className="buyer-page">
      {header}
      {load.rows.length === 0 ? (
        <EmptyState icon="heart" title="No favorites yet" description="Tap the heart on a book’s page to save it here." actionLabel="Search books" onAction={() => navigate('/search')} />
      ) : (
        <>
          <p className="buyer-hint">{t(load.rows.length === 1 ? '{n} saved book' : '{n} saved books', { n: load.rows.length })} · {t('Saved in this browser.')}</p>
          <ul className="buyer-list">
            {load.rows.map((r) => r.listing ? (
              <ListingCard
                key={r.listingId} listing={r.listing} href={bookPath(r.listingId)} navigate={navigate}
                footer={<Button variant="text" icon="heart" onClick={() => removeFavorite(me.id, r.listingId)}>Remove from favorites</Button>}
              />
            ) : (
              <li key={r.listingId} className="buyer-fav-missing">
                <p>{t('This book is no longer available.')}</p>
                <Button variant="text" onClick={() => removeFavorite(me.id, r.listingId)}>Remove</Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
