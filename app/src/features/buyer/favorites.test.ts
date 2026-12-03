import { afterEach, describe, expect, it } from 'vitest';
import type { Listing } from '../../contracts';
import { isFavorite, loadFavorites, removeFavorite, toggleFavorite } from './favorites';
import { computeNotices } from './notifications';

afterEach(() => localStorage.clear());

const book = (id: string, over: Partial<Listing> = {}) => ({ id, title: `Book ${id}`, sellerId: 'seller', publicationStatus: 'published', tradeStatus: 'available', ...over }) as Listing;
const empty = { knownIds: null, soldNotified: [], items: [] };

describe('favorites', () => {
  it('toggles per user, newest first', () => {
    expect(toggleFavorite('u1', 'a')).toBe(true);
    expect(toggleFavorite('u1', 'b')).toBe(true);
    expect(loadFavorites('u1').map((f) => f.listingId)).toEqual(['b', 'a']);
    expect(isFavorite('u2', 'a')).toBe(false);
    expect(toggleFavorite('u1', 'a')).toBe(false);
    removeFavorite('u1', 'b');
    expect(loadFavorites('u1')).toEqual([]);
    expect(loadFavorites(null)).toEqual([]);
  });

  it('ignores damaged storage', () => {
    localStorage.setItem('rebook.favorites.u1', '{bad json');
    expect(loadFavorites('u1')).toEqual([]);
  });
});

describe('notifications', () => {
  it('first check only sets a baseline; later new books from others are announced', () => {
    const first = computeNotices(empty, 'me', [book('a'), book('b')], []);
    expect(first.items).toEqual([]);
    const second = computeNotices(first, 'me', [book('a'), book('b'), book('c'), book('mine', { sellerId: 'me' })], []);
    expect(second.items.map((n) => `${n.kind}:${n.listingId}`)).toEqual(['newListing:c']);
    expect(second.items[0].read).toBe(false);
    // 再檢查一次不重複
    expect(computeNotices(second, 'me', [book('a'), book('b'), book('c')], [])).toBe(second);
  });

  it('announces a saved book being sold once', () => {
    const base = computeNotices(empty, 'me', [book('a')], ['a']);
    const sold = computeNotices(base, 'me', [book('a', { tradeStatus: 'sold' })], ['a']);
    expect(sold.items.map((n) => n.kind)).toEqual(['favoriteSold']);
    expect(computeNotices(sold, 'me', [book('a', { tradeStatus: 'sold' })], ['a'])).toBe(sold);
    // 沒收藏的書售出不通知
    expect(computeNotices(base, 'me', [book('a', { tradeStatus: 'sold' })], []).items).toEqual([]);
  });

  it('ignores drafts', () => {
    const base = computeNotices(empty, 'me', [], []);
    expect(computeNotices(base, 'me', [book('d', { publicationStatus: 'draft' })], []).items).toEqual([]);
  });
});
