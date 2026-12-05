import { afterEach, describe, expect, it } from 'vitest';
import type { Conversation, Listing, Message } from '../contracts';
import { cloudNameOf, createCloudSync, validListing, type CloudDb, type CloudUser } from './cloudSync';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const LS = 'rebook:v1:catalog:listings';
const CONV = 'rebook:v1:chat:conversations';
const MSG = 'rebook:v1:chat:messages';

function book(id: string, sellerId: string, over: Partial<Listing> = {}): Listing {
  return {
    id, sellerId, title: `Book ${id}`, author: 'A', edition: '1st', priceTwd: 300, description: '', coverUrl: null,
    courseUses: [], chapterConditions: [], chapterDisclosure: 'notDisclosed', totalChapters: null, defects: [], noKnownDefects: true,
    tradeStatus: 'available', publicationStatus: 'published', revision: 1,
    createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...over,
  } as Listing;
}

/** 記憶體裡的「雲端」：兩個瀏覽器共用 */
function fakeCloud() {
  const tables: Record<string, Map<string, Record<string, unknown>>> = {
    rebook_listings: new Map(), rebook_conversations: new Map(), rebook_messages: new Map(),
  };
  const db: CloudDb = {
    async select<T>(table: string) { return [...tables[table].values()] as T[]; },
    async upsert(table, rows, options) {
      for (const r of rows as Record<string, unknown>[]) {
        const id = r.id as string;
        if (options?.ignoreDuplicates && tables[table].has(id)) continue;
        tables[table].set(id, structuredClone(r));
      }
      return true;
    },
  };
  return { db, tables };
}

const read = <T,>(k: string) => JSON.parse(localStorage.getItem(k) ?? 'null') as T;
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

/** 換成某個人的瀏覽器（各自的 localStorage） */
const browsers = new Map<string, Record<string, string>>();
function useBrowser(name: string) {
  const save: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) as string; save[k] = localStorage.getItem(k) as string; }
  if (browsers.has('__current')) browsers.set(String(browsers.get('__current')?.name), save);
  localStorage.clear();
  for (const [k, v] of Object.entries(browsers.get(name) ?? {})) localStorage.setItem(k, v);
  browsers.set('__current', { name } as unknown as Record<string, string>);
}

afterEach(() => { localStorage.clear(); browsers.clear(); });

function syncer(db: CloudDb, me: CloudUser | null) {
  return createCloudSync({ db, me: async () => me, seedListings: () => [], nameOf: (id) => (id === A ? 'Amy' : 'Ben'), minIntervalMs: 0 });
}

describe('cloudSync', () => {
  it('別人刊登的書會出現在我的瀏覽器，草稿不會', async () => {
    const { db } = fakeCloud();
    useBrowser('amy');
    write(LS, [book('listing-a1', A), book('listing-a2', A, { publicationStatus: 'draft' })]);
    write(CONV, []); write(MSG, []);
    await syncer(db, { id: A, displayName: 'Amy' }).syncCatalog(true);

    useBrowser('ben');
    write(LS, []);
    // 雲端的 RLS 會擋掉別人的草稿；假雲端用 published 欄位模擬
    const visible: CloudDb = { ...db, select: async <T,>(t: string) => ((await db.select<Record<string, unknown>>(t)) ?? []).filter((r) => t !== 'rebook_listings' || r.published || r.seller_id === B) as T[] };
    await syncer(visible, { id: B, displayName: 'Ben' }).syncCatalog(true);
    expect(read<Listing[]>(LS).map((l) => l.id)).toEqual(['listing-a1']);
    expect(cloudNameOf(A)).toBe('Amy');
  });

  it('賣家改成已售出，買家同步後看到新狀態；示範書不會被雲端覆蓋', async () => {
    const { db, tables } = fakeCloud();
    useBrowser('amy');
    write(LS, [book('listing-a1', A)]);
    await syncer(db, { id: A, displayName: 'Amy' }).syncCatalog(true);
    useBrowser('ben');
    write(LS, [book('stub-econ', 'user-demo-seller-a')]);
    const ben = syncer(db, { id: B, displayName: 'Ben' });
    await ben.syncCatalog(true);

    useBrowser('amy');
    write(LS, [book('listing-a1', A, { tradeStatus: 'sold', updatedAt: '2026-12-02T00:00:00.000Z' })]);
    await syncer(db, { id: A, displayName: 'Amy' }).syncCatalog(true);
    // 有人想用示範書的 ID 冒充
    tables.rebook_listings.set('stub-econ', { id: 'stub-econ', seller_id: A, seller_name: 'x', published: true, data: book('stub-econ', A, { title: 'fake' }) });

    useBrowser('ben');
    await ben.syncCatalog(true);
    const list = read<Listing[]>(LS);
    expect(list.find((l) => l.id === 'listing-a1')?.tradeStatus).toBe('sold');
    expect(list.find((l) => l.id === 'stub-econ')?.title).toBe('Book stub-econ');
  });

  it('買家開對話、送訊息，賣家那邊收得到，也能回覆', async () => {
    const { db } = fakeCloud();
    useBrowser('amy');
    write(LS, [book('listing-a1', A)]); write(CONV, []); write(MSG, []);
    const amy = syncer(db, { id: A, displayName: 'Amy' });
    await amy.syncChat(true);

    useBrowser('ben');
    write(LS, []); write(CONV, []); write(MSG, []);
    const ben = syncer(db, { id: B, displayName: 'Ben' });
    await ben.syncChat(true);
    const conv: Conversation = { id: 'conv-x', listingId: 'listing-a1', buyerId: B, sellerId: A, createdAt: '2026-12-03T00:00:00.000Z' };
    write(CONV, [conv]);
    write(MSG, [{ id: 'msg-1', conversationId: 'conv-x', senderId: B, text: 'Still available?', createdAt: '2026-12-03T00:01:00.000Z' } satisfies Message]);
    await ben.syncChat(true);

    useBrowser('amy');
    await amy.syncChat(true);
    expect(read<Conversation[]>(CONV).map((c) => c.id)).toEqual(['conv-x']);
    expect(read<Message[]>(MSG).map((m) => m.text)).toEqual(['Still available?']);
    expect(cloudNameOf(B)).toBe('Ben');
    write(MSG, [...read<Message[]>(MSG), { id: 'msg-2', conversationId: 'conv-x', senderId: A, text: 'Yes!', createdAt: '2026-12-03T00:02:00.000Z' }]);
    await amy.syncChat(true);

    useBrowser('ben');
    await ben.syncChat(true);
    expect(read<Message[]>(MSG).map((m) => m.text)).toEqual(['Still available?', 'Yes!']);
  });

  it('只按聯絡賣家、還沒傳訊息的對話不會推給賣家', async () => {
    const { db, tables } = fakeCloud();
    useBrowser('amy');
    write(LS, [book('listing-a1', A)]); write(CONV, []); write(MSG, []);
    await syncer(db, { id: A, displayName: 'Amy' }).syncChat(true);

    useBrowser('ben');
    write(LS, []); write(CONV, []); write(MSG, []);
    const ben = syncer(db, { id: B, displayName: 'Ben' });
    await ben.syncChat(true);
    write(CONV, [{ id: 'conv-empty', listingId: 'listing-a1', buyerId: B, sellerId: A, createdAt: '2026-12-03T00:00:00.000Z' } satisfies Conversation]);
    await ben.syncChat(true);
    expect(tables.rebook_conversations.size).toBe(0);

    write(MSG, [{ id: 'msg-1', conversationId: 'conv-empty', senderId: B, text: 'Hi', createdAt: '2026-12-03T00:01:00.000Z' } satisfies Message]);
    await ben.syncChat(true);
    expect([...tables.rebook_conversations.keys()]).toEqual(['conv-empty']);
    expect([...tables.rebook_messages.keys()]).toEqual(['msg-1']);
  });

  it('賣家下架後，別人的瀏覽器也看不到（雲端讀不到就標成下架）', async () => {
    const { db, tables } = fakeCloud();
    useBrowser('amy');
    write(LS, [book('listing-a1', A)]); write(CONV, []); write(MSG, []);
    const amy = syncer(db, { id: A, displayName: 'Amy' });
    await amy.syncCatalog(true);
    useBrowser('ben');
    write(LS, []); write(CONV, []); write(MSG, []);
    const ben = syncer(db, { id: B, displayName: 'Ben' });
    await ben.syncCatalog(true);
    expect(read<Listing[]>(LS).map((l) => l.publicationStatus)).toEqual(['published']);

    // Amy 下架：雲端那列變成未發布，RLS 讓 Ben 讀不到（假雲端用過濾模擬）
    useBrowser('amy');
    write(LS, [book('listing-a1', A, { publicationStatus: 'unlisted', updatedAt: '2026-12-05T00:00:00.000Z' })]);
    await amy.syncCatalog(true);
    expect(tables.rebook_listings.get('listing-a1')?.published).toBe(false);
    const hidden: CloudDb = { ...db, async select<T>(table: string) { return ((await db.select<Record<string, unknown>>(table)) ?? []).filter((r) => table !== 'rebook_listings' || r.published) as T[]; } };
    useBrowser('ben');
    await syncer(hidden, { id: B, displayName: 'Ben' }).syncCatalog(true);
    expect(read<Listing[]>(LS).map((l) => l.publicationStatus)).toEqual(['unlisted']);

    // 重新上架 → Ben 又看得到
    useBrowser('amy');
    write(LS, [book('listing-a1', A, { publicationStatus: 'published', updatedAt: '2026-12-05T01:00:00.000Z' })]);
    await amy.syncCatalog(true);
    useBrowser('ben');
    await syncer(hidden, { id: B, displayName: 'Ben' }).syncCatalog(true);
    expect(read<Listing[]>(LS).map((l) => l.publicationStatus)).toEqual(['published']);
  });

  it('沒有登入政大帳號就不連線', async () => {
    let calls = 0;
    const db: CloudDb = { async select() { calls++; return []; }, async upsert() { calls++; return true; } };
    await syncer(db, null).syncCatalog(true);
    await syncer(db, null).syncChat(true);
    expect(calls).toBe(0);
  });

  it('擋掉格式不對或賣家不一致的資料列', () => {
    const ok = { id: 'listing-z', seller_id: A, seller_name: '', published: true, data: book('listing-z', A), updated_at: '' };
    expect(validListing(ok)).toBe(true);
    expect(validListing({ ...ok, seller_id: B })).toBe(false);
    expect(validListing({ ...ok, data: { ...ok.data, courseUses: 'x' as never } })).toBe(false);
  });
});
