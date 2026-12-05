/**
 * 共用資料同步（4 號，App 組合層）。
 *
 * 為什麼：5 號的 catalog／chat 把資料存在各自的瀏覽器（localStorage），別人刊登的書與訊息看不到。
 * 做法：不改 5 號的規則與介面，只在讀取前把 Supabase 上的資料合併進本機，寫入後把自己的資料推上去。
 * - 讀：書（已發布的＋自己的）、自己參與的對話與訊息 → 合併到本機儲存（雲端較新才覆蓋）。
 * - 寫：自己（政大帳號）建立或修改的書、自己開的對話、自己送的訊息 → 推到雲端。
 * - 權限由資料庫 Row Level Security 把關（supabase/shared-data.sql），這裡只是同步。
 * - 示範帳號的資料只留在本機，不上傳；沒有登入政大帳號時完全不連線。
 */
import type { Conversation, Listing, Message } from '../contracts';
import { createStorage } from '../services/storage';

export interface CloudUser { id: string; displayName: string }

/** 只用到的雲端操作（測試可注入假物件） */
export interface CloudDb {
  select<T>(table: string): Promise<T[] | null>;
  upsert(table: string, rows: object[], options?: { ignoreDuplicates?: boolean }): Promise<boolean>;
}

interface ListingRow { id: string; seller_id: string; seller_name: string; published: boolean; data: Listing; updated_at: string }
interface ConversationRow { id: string; listing_id: string; buyer_id: string; seller_id: string; buyer_name: string; seller_name: string; created_at: string }
interface MessageRow { id: string; conversation_id: string; sender_id: string; text: string; created_at: string }

const TRADE = new Set(['available', 'reserved', 'sold']);
const PUBLICATION = new Set(['draft', 'pendingPayment', 'published', 'unlisted']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 本機示範資料的 ID；雲端資料不能覆蓋它們 */
const LOCAL_ONLY_ID = /^(stub-|demo-|more-|listing-demo-|conv-demo-|msg-demo-|user-demo-)/;

/** 雲端讀到的書要長得像書，賣家欄位也要與資料列一致，才放進本機 */
export function validListing(row: ListingRow): row is ListingRow {
  const d = row?.data as Partial<Listing> | undefined;
  return Boolean(
    d && typeof d === 'object' && d.id === row.id && d.sellerId === row.seller_id && !LOCAL_ONLY_ID.test(row.id)
    && typeof d.title === 'string' && typeof d.updatedAt === 'string'
    && Array.isArray(d.courseUses) && Array.isArray(d.chapterConditions) && Array.isArray(d.defects)
    && TRADE.has(String(d.tradeStatus)) && PUBLICATION.has(String(d.publicationStatus))
    && (d.coverUrl === null || typeof d.coverUrl === 'string'),
  );
}

const names = new Map<string, string>();
/** 其他政大使用者的顯示名稱（從雲端資料列得知） */
export function cloudNameOf(userId: string): string | undefined {
  return names.get(userId);
}
function learn(id: string, name: string | undefined) {
  if (id && name && name.trim()) names.set(id, name.trim().slice(0, 80));
}

export interface CloudSyncDeps {
  db: CloudDb;
  /** 目前登入的政大帳號；沒有就不同步 */
  me: () => Promise<CloudUser | null>;
  /** 本機還沒有書單時要放的示範書（與 catalog 相同） */
  seedListings: () => Listing[];
  nameOf: (userId: string) => string;
  minIntervalMs?: number;
}

export function createCloudSync(deps: CloudSyncDeps) {
  const catalogStore = createStorage('catalog');
  const chatStore = createStorage('chat');
  const interval = deps.minIntervalMs ?? 4000;

  function throttled(run: () => Promise<void>) {
    let last = 0;
    let running: Promise<void> | null = null;
    return (force = false): Promise<void> => {
      if (running) return running;
      if (!force && Date.now() - last < interval) return Promise.resolve();
      running = run()
        .catch((e) => { console.warn('[cloudSync]', e); })
        .finally(() => { last = Date.now(); running = null; });
      return running;
    };
  }

  const syncCatalog = throttled(async () => {
    const me = await deps.me();
    if (!me) return;
    const rows = await deps.db.select<ListingRow>('rebook_listings');
    if (!rows) return;
    const remote = new Map<string, Listing>();
    for (const r of rows) {
      if (!validListing(r)) continue;
      remote.set(r.id, r.data);
      learn(r.seller_id, r.seller_name);
    }

    const read = catalogStore.read<Listing[]>('listings');
    if (!read.ok) return;
    const local = read.data ?? deps.seedListings();
    const byId = new Map(local.map((l) => [l.id, l] as const));
    let changed = read.data === null;
    for (const [id, r] of remote) {
      const l = byId.get(id);
      if (l && l.sellerId !== r.sellerId) continue; // 不讓雲端資料冒用本機同 ID 的書
      if (!l || r.updatedAt > l.updatedAt) { byId.set(id, r); changed = true; }
    }
    // 別人的書雲端已經讀不到（賣家下架）→ 本機也標成下架，搜尋與書本頁就不再顯示
    for (const l of byId.values()) {
      if (l.sellerId !== me.id && UUID.test(l.sellerId) && !LOCAL_ONLY_ID.test(l.id) && !remote.has(l.id) && l.publicationStatus === 'published') {
        byId.set(l.id, { ...l, publicationStatus: 'unlisted' });
        changed = true;
      }
    }
    if (changed) catalogStore.write('listings', [...byId.values()]);

    // 自己的書：雲端沒有或比較舊 → 推上去（包含這次修正前就刊登、只在本機的書）
    const mine = [...byId.values()].filter((l) => l.sellerId === me.id && UUID.test(me.id)
      && (!remote.has(l.id) || l.updatedAt > (remote.get(l.id) as Listing).updatedAt));
    if (mine.length) {
      await deps.db.upsert('rebook_listings', mine.map((l) => ({
        id: l.id, seller_id: l.sellerId, seller_name: me.displayName,
        published: l.publicationStatus === 'published', data: l, updated_at: l.updatedAt,
      })));
    }
  });

  const syncChat = throttled(async () => {
    const me = await deps.me();
    if (!me) return;
    await syncCatalog(); // 對話要有書才建得起來
    const convRows = await deps.db.select<ConversationRow>('rebook_conversations');
    const msgRows = await deps.db.select<MessageRow>('rebook_messages');
    if (!convRows || !msgRows) return;
    for (const c of convRows) { learn(c.buyer_id, c.buyer_name); learn(c.seller_id, c.seller_name); }

    const convRead = chatStore.read<Conversation[]>('conversations');
    const msgRead = chatStore.read<Message[]>('messages');
    if (!convRead.ok || !msgRead.ok || convRead.data === null || msgRead.data === null) return; // 等 chat 先放好示範資料

    const convs = new Map(convRead.data.map((c) => [c.id, c] as const));
    let convChanged = false;
    for (const r of convRows) {
      if (LOCAL_ONLY_ID.test(r.id) || convs.has(r.id)) continue;
      convs.set(r.id, { id: r.id, listingId: r.listing_id, buyerId: r.buyer_id, sellerId: r.seller_id, createdAt: r.created_at });
      convChanged = true;
    }
    if (convChanged) chatStore.write('conversations', [...convs.values()]);

    const msgs = new Map(msgRead.data.map((m) => [m.id, m] as const));
    let msgChanged = false;
    for (const r of msgRows) {
      if (LOCAL_ONLY_ID.test(r.id) || msgs.has(r.id) || !convs.has(r.conversation_id)) continue;
      msgs.set(r.id, { id: r.id, conversationId: r.conversation_id, senderId: r.sender_id, text: r.text, createdAt: r.created_at });
      msgChanged = true;
    }
    if (msgChanged) chatStore.write('messages', [...msgs.values()]);

    // 推上去：自己開、而且已經傳出訊息的對話（對方也是政大帳號）、自己在雲端對話裡送的訊息。
    // 只按「聯絡賣家」還沒傳訊息的對話留在本機，賣家看不到（像 LINE）。
    const remoteConv = new Set(convRows.map((c) => c.id));
    const sentIn = new Set([...msgs.values()].filter((m) => m.senderId === me.id).map((m) => m.conversationId));
    const newConvs = [...convs.values()].filter((c) => c.buyerId === me.id && UUID.test(c.sellerId) && !remoteConv.has(c.id) && sentIn.has(c.id));
    if (newConvs.length) {
      const pushed = await deps.db.upsert('rebook_conversations', newConvs.map((c) => ({
        id: c.id, listing_id: c.listingId, buyer_id: c.buyerId, seller_id: c.sellerId,
        buyer_name: me.displayName, seller_name: deps.nameOf(c.sellerId), created_at: c.createdAt,
      })), { ignoreDuplicates: true });
      if (pushed) newConvs.forEach((c) => remoteConv.add(c.id));
    }
    const remoteMsg = new Set(msgRows.map((m) => m.id));
    const newMsgs = [...msgs.values()].filter((m) => m.senderId === me.id && remoteConv.has(m.conversationId) && !remoteMsg.has(m.id));
    if (newMsgs.length) {
      await deps.db.upsert('rebook_messages', newMsgs.map((m) => ({
        id: m.id, conversation_id: m.conversationId, sender_id: m.senderId, text: m.text, created_at: m.createdAt,
      })), { ignoreDuplicates: true });
    }
  });

  return { syncCatalog, syncChat };
}

type AnyFn = (...args: never[]) => Promise<unknown>;

/** 讀之前先同步（節流），寫成功後立刻同步 */
export function wrapWithSync<T extends object>(service: T, sync: (force?: boolean) => Promise<void>, reads: (keyof T)[], writes: (keyof T)[]): void {
  const target = service as Record<keyof T, AnyFn>;
  for (const k of reads) {
    const orig = target[k].bind(service);
    target[k] = (async (...args: never[]) => { await sync(); return orig(...args); }) as AnyFn;
  }
  for (const k of writes) {
    const orig = target[k].bind(service);
    target[k] = (async (...args: never[]) => {
      await sync(); // 先拿到別人最新的資料（例如同一本書已經有對話）
      const r = await orig(...args);
      if ((r as { ok?: boolean })?.ok) await sync(true);
      return r;
    }) as AnyFn;
  }
}
