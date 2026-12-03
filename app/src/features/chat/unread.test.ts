import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Message } from '../../contracts';
import { UNREAD_EVENT, markConversationRead, unreadIn } from './unread';

const msg = (id: string, senderId: string, createdAt: string): Message => ({ id, conversationId: 'c1', senderId, text: id, createdAt });
const thread = [
  msg('a', 'buyer', '2026-12-01T10:00:00.000Z'),
  msg('b', 'seller', '2026-12-01T10:05:00.000Z'),
  msg('c', 'buyer', '2026-12-01T10:06:00.000Z'),
];

afterEach(() => localStorage.clear());

describe('unread messages', () => {
  it('counts only the other person’s messages after the last read one', () => {
    expect(unreadIn(thread, 'seller', 'c1')).toBe(2);
    expect(unreadIn(thread, 'buyer', 'c1')).toBe(1);
    expect(unreadIn(thread, undefined, 'c1')).toBe(0);
  });

  it('marking read clears the count, per user, and never moves backwards', () => {
    const fired = vi.fn();
    window.addEventListener(UNREAD_EVENT, fired);
    markConversationRead('seller', 'c1', '2026-12-01T10:06:00.000Z');
    expect(unreadIn(thread, 'seller', 'c1')).toBe(0);
    expect(unreadIn(thread, 'buyer', 'c1')).toBe(1); // 另一位使用者不受影響
    markConversationRead('seller', 'c1', '2026-12-01T10:00:00.000Z');
    expect(unreadIn(thread, 'seller', 'c1')).toBe(0);
    expect(fired).toHaveBeenCalledTimes(1);
    window.removeEventListener(UNREAD_EVENT, fired);
    const next = [...thread, msg('d', 'buyer', '2026-12-01T11:00:00.000Z')];
    expect(unreadIn(next, 'seller', 'c1')).toBe(1);
  });
});
