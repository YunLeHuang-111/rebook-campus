/**
 * 未讀訊息（4 號，2026-12-03）。聊天服務契約沒有「已讀」欄位，所以由介面記錄
 * 「這個使用者在這段對話讀到哪一則」，存在本機 localStorage（每位使用者分開），不改 5 號的聊天服務。
 * 未讀 ＝ 對方傳的、時間晚於已讀位置的訊息。打開對話頁就算讀完。
 * 像 LINE：自己的訊息永遠不算未讀；自己回覆過，代表之前對方的訊息都看過了（2026-12-04）。
 */
import { useEffect, useState } from 'react';
import type { Id, Message, Services } from '../../contracts';

const KEY = (userId: Id) => `rebook.chatRead.${userId}`;
export const UNREAD_EVENT = 'rebook:unread-changed';

type ReadMap = Record<Id, string>;

function readMap(userId: Id): ReadMap {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(userId)) ?? '{}') as unknown;
    return v && typeof v === 'object' ? (v as ReadMap) : {};
  } catch { return {}; }
}

/** 標記讀到某則訊息（時間只會往後移） */
export function markConversationRead(userId: Id, conversationId: Id, lastCreatedAt: string): void {
  const map = readMap(userId);
  if (map[conversationId] && Date.parse(map[conversationId]) >= Date.parse(lastCreatedAt)) return;
  map[conversationId] = lastCreatedAt;
  try { localStorage.setItem(KEY(userId), JSON.stringify(map)); } catch { /* 存不了就下次再算 */ }
  window.dispatchEvent(new Event(UNREAD_EVENT));
}

export function unreadIn(messages: Message[], userId: Id | undefined, conversationId: Id): number {
  if (!userId) return 0;
  // 用時間數值比較：雲端時間是「+00:00」、本機是「Z」，字串比較會出錯
  const time = (iso: string | undefined) => { const n = Date.parse(iso ?? ''); return Number.isNaN(n) ? 0 : n; };
  let since = time(readMap(userId)[conversationId]);
  for (const m of messages) if (m.senderId === userId) since = Math.max(since, time(m.createdAt));
  return messages.filter((m) => m.senderId !== userId && time(m.createdAt) > since).length;
}

/** 目前使用者所有對話的未讀總數；沒登入或讀不到就是 0 */
export async function countAllUnread(services: Services): Promise<number> {
  const [ur, cr] = await Promise.all([services.auth.getCurrentUser(), services.chat.listConversations()]);
  const me = ur.ok ? ur.data : null;
  if (!me || !cr.ok) return 0;
  const counts = await Promise.all(cr.data.map(async (c) => {
    const mr = await services.chat.listMessages(c.id);
    return mr.ok ? unreadIn(mr.data, me.id, c.id) : 0;
  }));
  return counts.reduce((a, b) => a + b, 0);
}

/** 底部導覽用：換頁、標記已讀、其他分頁改資料時重算，另外每 15 秒重算一次（同瀏覽器示範不是即時聊天） */
export function useUnreadTotal(services: Services, refreshKey: unknown): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const run = () => { countAllUnread(services).then((v) => { if (alive) setN(v); }, () => { /* 保持原值 */ }); };
    run();
    const timer = setInterval(run, 15000);
    window.addEventListener(UNREAD_EVENT, run);
    window.addEventListener('storage', run);
    return () => { alive = false; clearInterval(timer); window.removeEventListener(UNREAD_EVENT, run); window.removeEventListener('storage', run); };
  }, [services, refreshKey]);
  return n;
}
