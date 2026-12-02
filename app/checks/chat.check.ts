import { FIXTURE_IDS, getDemoUsers } from '../src/fixtures';
import { createCatalogService } from '../src/services/catalog';
import { createChatService } from '../src/services/chat';
import { createMemoryBackend, createStorage } from '../src/services/storage';
import { ok, type User } from '../src/contracts';

import { createChecker } from './harness';

const { check, summary } = createChecker('chat');

const U = FIXTURE_IDS.users;
const L = FIXTURE_IDS.listings;
const C = FIXTURE_IDS.conversations;
const users = new Map(getDemoUsers().map((u) => [u.id, u] as const));
let current: User | null = null;
const as = (id: string | null) => {
  current = id ? users.get(id)! : null;
};

const backend = createMemoryBackend();
let t = Date.parse('2026-12-02T00:00:00Z');
let n = 0;
const clock = () => new Date((t += 1000));
const ids = (p: string) => `${p}-t${++n}`;
const getCurrentUser = async () => ok(current);

function build() {
  const catalog = createCatalogService(
    { getCurrentUser, getPaidEntitlement: async () => ok({ paid: false }) },
    { storage: createStorage('catalog', { backend }), now: clock, newId: ids },
  );
  const chat = createChatService(
    { getCurrentUser, getListing: catalog.getListing },
    { storage: createStorage('chat', { backend }), now: clock, newId: ids },
  );
  return { catalog, chat };
}
const { catalog, chat } = build();

export async function run() {
  // ── 建立對話守門 ──
  as(null);
  let g = await chat.getOrCreateConversation(L.accounting14SellerA);
  check('guest cannot create', !g.ok && g.error.code === 'UNVERIFIED');
  as(U.unverified);
  g = await chat.getOrCreateConversation(L.accounting14SellerA);
  check('unverified cannot create', !g.ok && g.error.code === 'UNVERIFIED');
  as(U.sellerA);
  g = await chat.getOrCreateConversation(L.accounting14SellerA);
  check('cannot contact self', !g.ok && g.error.code === 'FORBIDDEN');
  as(U.buyer);
  g = await chat.getOrCreateConversation(L.pendingSellerB);
  check('pending listing NOT_FOUND', !g.ok && g.error.code === 'NOT_FOUND');
  g = await chat.getOrCreateConversation('nope');
  check('missing listing NOT_FOUND', !g.ok && g.error.code === 'NOT_FOUND');

  // 已售出：不能新開，既有對話可回
  g = await chat.getOrCreateConversation(L.accounting13SellerB);
  check('sold: existing conv returned', g.ok && g.data.id === C.buyerAcc13B);
  as(U.sellerA);
  g = await chat.getOrCreateConversation(L.accounting13SellerB);
  check('sold: new conv blocked', !g.ok && g.error.code === 'CONFLICT');

  // 保留中：可以新開
  g = await chat.getOrCreateConversation(L.accounting14SellerB);
  check('reserved: new conv allowed (sellerA as buyer)', g.ok && g.data.buyerId === U.sellerA && g.data.sellerId === U.sellerB);

  // 可購買：買家新開；連點不重複
  as(U.buyer);
  const [a1, a2] = await Promise.all([chat.getOrCreateConversation(L.accounting14SellerA), chat.getOrCreateConversation(L.accounting14SellerA)]);
  check('double click same conv', a1.ok && a2.ok && a1.data.id === a2.data.id, [a1, a2]);
  const convA = a1.ok ? a1.data : null!;
  check('conv triple', convA.listingId === L.accounting14SellerA && convA.buyerId === U.buyer && convA.sellerId === U.sellerA);
  const again = await chat.getOrCreateConversation(L.accounting14SellerA);
  check('get existing', again.ok && again.data.id === convA.id);

  // 同書不同賣家不混線
  const convB = await chat.getOrCreateConversation(L.accounting14SellerB);
  check('same book diff seller separate', convB.ok && convB.data.id === C.buyerAcc14B && convB.data.id !== convA.id);

  // ── 送訊 ──
  let m = await chat.sendMessage(convA.id, '   ');
  check('blank rejected', !m.ok && m.error.code === 'VALIDATION_ERROR');
  m = await chat.sendMessage(convA.id, '字'.repeat(2001));
  check('2001 chars rejected', !m.ok && m.error.code === 'VALIDATION_ERROR');
  m = await chat.sendMessage(convA.id, '字'.repeat(2000));
  check('2000 chars ok', m.ok);
  m = await chat.sendMessage(convA.id, '  你好，第3章劃記多嗎？  ');
  check('send trimmed', m.ok && m.data.text === '你好，第3章劃記多嗎？' && m.data.senderId === U.buyer);

  as(U.sellerA);
  m = await chat.sendMessage(convA.id, '不多，大概一半頁面');
  check('seller replies', m.ok && m.data.senderId === U.sellerA);
  as(U.sellerB);
  m = await chat.sendMessage(convA.id, '插話');
  check('outsider cannot send', !m.ok && m.error.code === 'NOT_FOUND');
  let lm = await chat.listMessages(convA.id);
  check('outsider cannot read', !lm.ok && lm.error.code === 'NOT_FOUND');

  // 售後：已售出商品的既有對話仍可送訊
  as(U.buyer);
  m = await chat.sendMessage(C.buyerAcc13B, '請問有附解答嗎？');
  check('sold conv post-sale message ok', m.ok);

  // 未驗證不能送訊
  as(U.unverified);
  m = await chat.sendMessage(convA.id, 'hi');
  check('unverified cannot send', !m.ok && m.error.code === 'UNVERIFIED');

  // ── 列表與重整 ──
  as(U.buyer);
  const fresh = build().chat; // 模擬重新整理
  lm = await fresh.listMessages(convA.id);
  check('messages persist & ordered', lm.ok && lm.data.length === 3 && lm.data[2].senderId === U.sellerA, lm);
  const lb = await fresh.listMessages(C.buyerAcc14B);
  check('no cross-talk', lb.ok && lb.data.every((x) => x.conversationId === C.buyerAcc14B) && lb.data.length === 2);

  const sum = await fresh.listConversationSummaries();
  check('buyer summaries count', sum.ok && sum.data.length === 3, sum.ok && sum.data.map((s) => s.conversation.id));
  if (sum.ok) {
    check('sorted by last activity', sum.data[0].conversation.id === C.buyerAcc13B, sum.data.map((s) => s.conversation.id));
    const sA = sum.data.find((s) => s.conversation.id === convA.id)!;
    check('summary role/counterpart', sA.myRole === 'buyer' && sA.counterpartId === U.sellerA && sA.counterpartName === '示範賣家 阿哲');
    check('summary last message', sA.lastMessage?.text === '不多，大概一半頁面');
    check('summary listing', sA.listing?.id === L.accounting14SellerA);
  }
  as(U.sellerA);
  const sumSeller = await fresh.listConversationSummaries();
  check('seller sees as seller and as buyer', sumSeller.ok && sumSeller.data.some((s) => s.myRole === 'seller' && s.counterpartId === U.buyer) && sumSeller.data.some((s) => s.myRole === 'buyer'));
  const lc = await fresh.listConversations();
  check('listConversations matches summaries', lc.ok && sumSeller.ok && lc.data.length === sumSeller.data.length);
  as(U.unverified);
  const empty = await fresh.listConversationSummaries();
  check('empty list', empty.ok && empty.data.length === 0);

  // 交易狀態變更反映在對話商品摘要
  as(U.sellerA);
  await catalog.setTradeStatus(L.accounting14SellerA, 'reserved');
  as(U.buyer);
  const s2 = await chat.listConversationSummaries();
  check('summary reflects reserved', s2.ok && s2.data.find((s) => s.conversation.id === convA.id)?.listing?.tradeStatus === 'reserved');
  as(U.sellerA);
  await catalog.setTradeStatus(L.accounting14SellerA, 'sold');
  as(U.buyer);
  g = await chat.getOrCreateConversation(L.accounting14SellerA);
  check('after sold existing conv still reachable', g.ok && g.data.id === convA.id);
  m = await chat.sendMessage(convA.id, '售後問題');
  check('after sold can still message', m.ok);

  // ── getUser dep ──
  const withGetUser = createChatService(
    { getCurrentUser, getListing: catalog.getListing, getUser: async (id) => ok(id === U.sellerA ? { ...users.get(id)!, displayName: '自訂名' } : null) },
    { storage: createStorage('chat', { backend }) },
  );
  const s3 = await withGetUser.listConversationSummaries();
  check('getUser used', s3.ok && s3.data.find((s) => s.counterpartId === U.sellerA)?.counterpartName === '自訂名');
  check('getUser fallback', s3.ok && s3.data.find((s) => s.counterpartId === U.sellerB)?.counterpartName === '示範賣家 小葳');

  // ── reset ──
  const r = await chat.resetDemoData();
  const afterReset = await chat.listConversationSummaries();
  check('reset restores fixtures', r.ok && afterReset.ok && afterReset.data.length === 2);
  return summary();
}
