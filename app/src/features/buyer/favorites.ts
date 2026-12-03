/**
 * 收藏（4 號，2026-12-03）。契約沒有收藏服務，所以存在本機 localStorage，每位使用者分開：
 * `rebook.favorites.<使用者 ID>` → [{ listingId, savedAt }]，新收藏在前。
 */
import { useEffect, useState } from 'react';
import type { Id } from '../../contracts';

export interface Favorite { listingId: Id; savedAt: string }

const KEY = (userId: Id) => `rebook.favorites.${userId}`;
export const FAVORITES_EVENT = 'rebook:favorites-changed';
/** 收藏上限，避免 localStorage 無限長大 */
export const FAVORITES_MAX = 200;

export function loadFavorites(userId: Id | undefined | null): Favorite[] {
  if (!userId) return [];
  try {
    const v = JSON.parse(localStorage.getItem(KEY(userId)) ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((f): f is Favorite => Boolean(f) && typeof f.listingId === 'string' && typeof f.savedAt === 'string') : [];
  } catch { return []; }
}

function save(userId: Id, list: Favorite[]): boolean {
  try {
    localStorage.setItem(KEY(userId), JSON.stringify(list));
    window.dispatchEvent(new Event(FAVORITES_EVENT));
    return true;
  } catch { return false; }
}

export function isFavorite(userId: Id | undefined | null, listingId: Id): boolean {
  return loadFavorites(userId).some((f) => f.listingId === listingId);
}

/** 加入或移除收藏；回傳新的狀態，存不了回傳 null */
export function toggleFavorite(userId: Id, listingId: Id, now = new Date()): boolean | null {
  const list = loadFavorites(userId);
  const on = list.some((f) => f.listingId === listingId);
  const next = on ? list.filter((f) => f.listingId !== listingId) : [{ listingId, savedAt: now.toISOString() }, ...list].slice(0, FAVORITES_MAX);
  return save(userId, next) ? !on : null;
}

export function removeFavorite(userId: Id, listingId: Id): void {
  save(userId, loadFavorites(userId).filter((f) => f.listingId !== listingId));
}

/** 目前使用者的收藏數（收藏變動時更新） */
export function useFavoriteCount(userId: Id | undefined | null): number {
  const [n, setN] = useState(() => loadFavorites(userId).length);
  useEffect(() => {
    const run = () => setN(loadFavorites(userId).length);
    run();
    window.addEventListener(FAVORITES_EVENT, run);
    window.addEventListener('storage', run);
    return () => { window.removeEventListener(FAVORITES_EVENT, run); window.removeEventListener('storage', run); };
  }, [userId]);
  return n;
}
