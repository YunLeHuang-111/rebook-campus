/**
 * 通知（首頁小鈴鐺，4 號，2026-12-03）。契約沒有通知服務，由介面比對書架變化產生，存在本機（每位使用者分開）：
 * - 新書上架：別人新發布的書（第一次使用時，把當下所有書當作「已知」，之後才通知新的，不會一次灌入整個書架）。
 * - 收藏的書已售出：收藏清單裡的書變成「已售出」時通知一次。
 * 只在開首頁、開通知頁與定時重算時檢查，不是即時推播。
 */
import { useEffect, useState } from 'react';
import type { Id, Listing, Services } from '../../contracts';
import { loadFavorites } from './favorites';

export type NoticeKind = 'newListing' | 'favoriteSold';
export interface Notice {
  id: string;
  kind: NoticeKind;
  listingId: Id;
  /** 通知當下的書名（書之後被刪也能顯示） */
  title: string;
  at: string;
  read: boolean;
}

interface State { knownIds: Id[] | null; soldNotified: Id[]; items: Notice[] }

const KEY = (userId: Id) => `rebook.notices.${userId}`;
export const NOTICES_EVENT = 'rebook:notices-changed';
export const NOTICES_MAX = 50;

function load(userId: Id): State {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(userId)) ?? 'null') as Partial<State> | null;
    return {
      knownIds: Array.isArray(v?.knownIds) ? v.knownIds : null,
      soldNotified: Array.isArray(v?.soldNotified) ? v.soldNotified : [],
      items: Array.isArray(v?.items) ? v.items : [],
    };
  } catch { return { knownIds: null, soldNotified: [], items: [] }; }
}

function save(userId: Id, s: State): void {
  try { localStorage.setItem(KEY(userId), JSON.stringify(s)); } catch { /* 存不了就下次再算 */ }
  window.dispatchEvent(new Event(NOTICES_EVENT));
}

/** 純函式：比對書架與收藏，回傳新的狀態（方便測試） */
export function computeNotices(prev: State, userId: Id, listings: Listing[], favoriteIds: Id[], now = new Date()): State {
  const at = now.toISOString();
  const fresh: Notice[] = [];
  const published = listings.filter((l) => l.publicationStatus === 'published');
  let knownIds = prev.knownIds;
  if (knownIds === null) {
    knownIds = published.map((l) => l.id); // 第一次：建立基準，不通知
  } else {
    const known = new Set(knownIds);
    for (const l of published) {
      if (known.has(l.id)) continue;
      known.add(l.id);
      if (l.sellerId !== userId) fresh.push({ id: `new:${l.id}`, kind: 'newListing', listingId: l.id, title: l.title, at, read: false });
    }
    knownIds = [...known];
  }
  const soldNotified = new Set(prev.soldNotified);
  const byId = new Map(listings.map((l) => [l.id, l]));
  for (const id of favoriteIds) {
    const l = byId.get(id);
    if (l && l.tradeStatus === 'sold' && !soldNotified.has(id)) {
      soldNotified.add(id);
      fresh.push({ id: `sold:${id}`, kind: 'favoriteSold', listingId: id, title: l.title, at, read: false });
    }
  }
  if (!fresh.length && prev.knownIds !== null) return prev;
  return { knownIds, soldNotified: [...soldNotified], items: [...fresh, ...prev.items].slice(0, NOTICES_MAX) };
}

/** 檢查書架並更新通知；回傳目前使用者的通知（沒登入回傳 null） */
export async function syncNotices(services: Services): Promise<{ userId: Id; items: Notice[] } | null> {
  const [ur, sr] = await Promise.all([services.auth.getCurrentUser(), services.catalog.search({})]);
  const me = ur.ok ? ur.data : null;
  if (!me) return null;
  const prev = load(me.id);
  if (!sr.ok) return { userId: me.id, items: prev.items };
  const favoriteIds = loadFavorites(me.id).map((f) => f.listingId);
  // 收藏的書不在搜尋結果時（例如被下架）單獨查一次
  const seen = new Set(sr.data.map((l) => l.id));
  const extra = await Promise.all(favoriteIds.filter((id) => !seen.has(id)).map((id) => services.catalog.getListing(id)));
  const listings = [...sr.data, ...extra.flatMap((r) => (r.ok ? [r.data] : []))];
  const next = computeNotices(prev, me.id, listings, favoriteIds);
  if (next !== prev) save(me.id, next);
  return { userId: me.id, items: next.items };
}

export function markAllNoticesRead(userId: Id): void {
  const s = load(userId);
  if (!s.items.some((n) => !n.read)) return;
  save(userId, { ...s, items: s.items.map((n) => ({ ...n, read: true })) });
}

/** 鈴鐺上的未讀數：開頁時檢查一次，之後每 30 秒、或通知／收藏變動時更新 */
export function useUnreadNotices(services: Services): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const run = () => { syncNotices(services).then((r) => { if (alive) setN(r ? r.items.filter((x) => !x.read).length : 0); }, () => { /* 保持原值 */ }); };
    run();
    const timer = setInterval(run, 30000);
    window.addEventListener(NOTICES_EVENT, run);
    window.addEventListener('storage', run);
    return () => { alive = false; clearInterval(timer); window.removeEventListener(NOTICES_EVENT, run); window.removeEventListener('storage', run); };
  }, [services]);
  return n;
}
