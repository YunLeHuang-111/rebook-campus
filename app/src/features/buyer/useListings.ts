import { useEffect, useState } from 'react';
import type { Listing, Services } from '../../contracts';
import { searchListings, type BuyerQuery } from './matching';

export type ListingsLoad = { state: 'loading' } | { state: 'error'; message: string; code: string } | { state: 'done'; listings: Listing[] };

/** catalog.search 包一層 loading／error／retry（買家書架頁共用）。 */
export function useListings(services: Services, query: BuyerQuery): [ListingsLoad, () => void] {
  const [load, setLoad] = useState<ListingsLoad>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const key = JSON.stringify(query);
  useEffect(() => {
    let alive = true;
    setLoad({ state: 'loading' });
    searchListings(services, JSON.parse(key) as BuyerQuery).then((r) => {
      if (!alive) return;
      setLoad(r.ok ? { state: 'done', listings: r.data } : { state: 'error', message: r.error.message, code: r.error.code });
    });
    return () => { alive = false; };
  }, [services, key, reloadKey]);
  return [load, () => setReloadKey((k) => k + 1)];
}
