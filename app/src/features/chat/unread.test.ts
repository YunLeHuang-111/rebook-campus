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
  it('counts only the other person’s messages after my last read or my last reply (like LINE)', () => {
    expect(unreadIn(thread, 'seller', 'c1')).toBe(1); // a 已被 b 回覆過，只剩 c
    expect(unreadIn(thread, 'buyer', 'c1')).toBe(0); // 最後一則是自己傳的：不顯示未讀
    expect(unreadIn(thread, undefined, 'c1')).toBe(0);
    expect(unreadIn([msg('x', 'seller', '2026-12-01T09:00:00.000Z')], 'buyer', 'c1')).toBe(1);
  });

  it('compares times as instants, not strings (cloud uses +00:00, local uses Z)', () => {
    const mixed = [
      msg('mine', 'buyer', '2026-12-01T10:00:00.500Z'),
      msg('theirs', 'seller', '2026-12-01T10:00:00.2+00:00'),
    ];
    expect(unreadIn(mixed, 'buyer', 'c1')).toBe(0);
    markConversationRead('seller', 'c1', '2026-12-01T10:00:00.9+00:00');
    expect(unreadIn(mixed, 'seller', 'c1')).toBe(0);
  });

  it('marking read clears the count, per user, and never moves backwards', () => {
    const fired = vi.fn();
    window.addEventListener(UNREAD_EVENT, fired);
    markConversationRead('seller', 'c1', '2026-12-01T10:06:00.000Z');
    expect(unreadIn(thread, 'seller', 'c1')).toBe(0);
    expect(unreadIn([thread[1]], 'buyer', 'c1')).toBe(1); // 另一位使用者不受影響
    markConversationRead('seller', 'c1', '2026-12-01T10:00:00.000Z');
    expect(unreadIn(thread, 'seller', 'c1')).toBe(0);
    expect(fired).toHaveBeenCalledTimes(1);
    window.removeEventListener(UNREAD_EVENT, fired);
    const next = [...thread, msg('d', 'buyer', '2026-12-01T11:00:00.000Z')];
    expect(unreadIn(next, 'seller', 'c1')).toBe(1);
  });
});
