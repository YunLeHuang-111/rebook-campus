import { FIXTURE_IDS, getDemoUsers } from '../src/fixtures';
import { createCatalogService } from '../src/services/catalog';
import { createMemoryBackend, createStorage } from '../src/services/storage';
import { ok, type DraftInput, type User } from '../src/contracts';

import { createChecker } from './harness';

const { check, summary } = createChecker('catalog');

const U = FIXTURE_IDS.users;
const LID = FIXTURE_IDS.listings;
const users = new Map(getDemoUsers().map((u) => [u.id, u] as const));
let current: User | null = null;
const as = (id: string | null) => {
  current = id ? users.get(id)! : null;
};
const paid = new Set<string>(); // `${draftId}|${orderId}|${revision}`
let entitlementCalls = 0;

function makeService(backend = createMemoryBackend()) {
  let t = Date.parse('2026-12-02T00:00:00Z');
  let n = 0;
  return {
    backend,
    svc: createCatalogService(
      {
        getCurrentUser: async () => ok(current),
        getPaidEntitlement: async (d, o, r) => {
          entitlementCalls++;
          return ok({ paid: paid.has(`${d}|${o}|${r}`) });
        },
      },
      { storage: createStorage('catalog', { backend }), now: () => new Date((t += 1000)), newId: (p) => `${p}-t${++n}` },
    ),
  };
}

const { svc, backend } = makeService();

const baseInput = (): DraftInput => ({
  title: '  統計學（示範）  ',
  author: '假作者',
  edition: '第3版',
  priceTwd: 300,
  description: '',
  coverUrl: null,
  courseUses: [{ teacherName: ' 王示範 ', courseName: '統計學', academicYear: 115, semester: 'first', sourceNote: '' }],
  chapterConditions: [
    { chapterNumber: 2, chapterTitle: 'B', highlighting: 'none', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [] },
    { chapterNumber: 1, chapterTitle: 'A', highlighting: 'some', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [] },
  ],
  chapterDisclosure: 'partial',
  totalChapters: 8,
  defects: [],
  noKnownDefects: true,
});

export async function run() {
  // ── 搜尋 ──
  as(null);
  let s = await svc.search({});
  check('search only published', s.ok && s.data.length === 4 && s.data.every((l) => l.publicationStatus === 'published'), s.ok && s.data.map((l) => l.id));
  s = await svc.search({ teacherName: '王示範', academicYear: 115 });
  check('trap: 王示範+115 no acc14-a', s.ok && !s.data.some((l) => l.id === LID.accounting14SellerA), s.ok && s.data.map((l) => l.id));
  s = await svc.search({ teacherName: '陳範例', academicYear: 115, semester: 'first' });
  check('陳範例 115 上 -> acc14-a only', s.ok && s.data.length === 1 && s.data[0].id === LID.accounting14SellerA);
  s = await svc.search({ teacherName: '王示範', academicYear: 114, semester: 'first', edition: '第14版' });
  check('王示範 114 上 14版 -> a,b', s.ok && s.data.map((l) => l.id).sort().join() === [LID.accounting14SellerA, LID.accounting14SellerB].sort().join());
  s = await svc.search({ keyword: '  個體經濟學  ' });
  check('keyword trim excludes pending', s.ok && s.data.length === 1 && s.data[0].id === LID.micro5SellerA);
  s = await svc.search({ keyword: 'ＳＥＭＰＬＥ' });
  check('no result empty', s.ok && s.data.length === 0);
  s = await svc.search({ courseName: '會計學（一）', tradeStatus: 'sold' });
  check('fullwidth course + sold', s.ok && s.data.length === 1 && s.data[0].id === LID.accounting13SellerB);
  s = await svc.search({ minPrice: 300, maxPrice: 460 });
  check('price range', s.ok && s.data.map((l) => l.id).sort().join() === [LID.accounting14SellerA, LID.accounting14SellerB].sort().join());
  s = await svc.search({ minPrice: 500, maxPrice: 100 });
  check('bad price range', !s.ok && s.error.code === 'VALIDATION_ERROR');
  s = await svc.search({ teacherName: '   ' });
  check('blank filter ignored', s.ok && s.data.length === 4);

  // ── getListing ──
  let g = await svc.getListing(LID.pendingSellerB);
  check('pending hidden from guest', !g.ok && g.error.code === 'NOT_FOUND');
  as(U.sellerB);
  g = await svc.getListing(LID.pendingSellerB);
  check('pending visible to owner', g.ok);
  as(U.buyer);
  g = await svc.getListing(LID.draftSellerA);
  check('draft hidden from other', !g.ok && g.error.code === 'NOT_FOUND');
  g = await svc.getListing('nope');
  check('missing NOT_FOUND', !g.ok && g.error.code === 'NOT_FOUND');

  // ── saveDraft ──
  as(null);
  let d = await svc.saveDraft(baseInput());
  check('draft needs user', !d.ok && d.error.code === 'UNVERIFIED');
  as(U.unverified);
  d = await svc.saveDraft(baseInput());
  check('unverified can save draft', d.ok);
  as(U.sellerA);
  d = await svc.saveDraft(baseInput());
  check('create draft', d.ok && d.data.revision === 1 && d.data.publicationStatus === 'draft' && d.data.sellerId === U.sellerA);
  if (!d.ok) throw new Error('stop');
  const draft = d.data;
  check('trimmed', draft.title === '統計學（示範）' && draft.courseUses[0].teacherName === '王示範');
  check('chapters sorted', draft.chapterConditions.map((c) => c.chapterNumber).join() === '1,2');
  check('courseUse edition + source set by service', draft.courseUses[0].edition === '第3版' && draft.courseUses[0].sourceType === 'sellerReported');

  // 重新建立服務（模擬重新整理）資料仍在
  const reloaded = makeService(backend).svc;
  const own = await reloaded.getOwnListings();
  check('persist across reload', own.ok && own.data.some((l) => l.id === draft.id));

  const same = await svc.saveDraft({ ...baseInput(), id: draft.id, courseUses: [{ ...baseInput().courseUses[0], id: draft.courseUses[0].id }] }, 1);
  check('no-op save keeps revision', same.ok && same.data.revision === 1, same);
  const edited = await svc.saveDraft({ ...baseInput(), id: draft.id, priceTwd: 280 }, 1);
  check('edit bumps revision', edited.ok && edited.data.revision === 2 && edited.data.priceTwd === 280);
  const stale = await svc.saveDraft({ ...baseInput(), id: draft.id, priceTwd: 270 }, 1);
  check('stale revision CONFLICT', !stale.ok && stale.error.code === 'CONFLICT');
  const dup = await svc.saveDraft({ ...baseInput(), id: draft.id, chapterConditions: [baseInput().chapterConditions[0], baseInput().chapterConditions[0]] }, 2);
  check('dup chapter rejected', !dup.ok && dup.error.code === 'VALIDATION_ERROR' && !!dup.error.fields?.some((f) => f.field === 'chapterConditions.1.chapterNumber'));
  const badPrice = await svc.saveDraft({ ...baseInput(), id: draft.id, priceTwd: 12.5 }, 2);
  check('bad price rejected keeps data', !badPrice.ok && (await svc.getListing(draft.id)).ok);
  const incomplete = await svc.saveDraft({ ...baseInput(), title: '', priceTwd: null, courseUses: [{ teacherName: '', courseName: '', academicYear: null, semester: null, sourceNote: '' }] });
  check('incomplete draft allowed', incomplete.ok);
  as(U.sellerB);
  const steal = await svc.saveDraft({ ...baseInput(), id: draft.id });
  check('other user cannot edit draft', !steal.ok && steal.error.code === 'NOT_FOUND');
  const editPub = await svc.saveDraft({ ...baseInput(), id: LID.accounting14SellerB });
  check('published not editable', !editPub.ok && editPub.error.code === 'CONFLICT');

  // ── setTradeStatus ──
  as(U.buyer);
  let t = await svc.setTradeStatus(LID.accounting14SellerA, 'reserved');
  check('non-owner cannot set status', !t.ok && t.error.code === 'FORBIDDEN');
  as(U.sellerA);
  t = await svc.setTradeStatus(LID.accounting14SellerA, 'reserved');
  check('available->reserved', t.ok && t.data.tradeStatus === 'reserved');
  t = await svc.setTradeStatus(LID.accounting14SellerA, 'available');
  check('reserved->available', t.ok && t.data.tradeStatus === 'available');
  t = await svc.setTradeStatus(LID.draftSellerA, 'reserved');
  check('draft status CONFLICT', !t.ok && t.error.code === 'CONFLICT');
  t = await svc.setTradeStatus(LID.accounting14SellerA, 'sold');
  check('->sold', t.ok && t.data.tradeStatus === 'sold');
  t = await svc.setTradeStatus(LID.accounting14SellerA, 'available');
  check('sold terminal', !t.ok && t.error.code === 'CONFLICT');
  s = await svc.search({ tradeStatus: 'sold' });
  check('search reflects sold', s.ok && s.data.some((l) => l.id === LID.accounting14SellerA));
  const rev = (await svc.getListing(LID.accounting14SellerA));
  check('trade status not bump revision', rev.ok && rev.data.revision === 3);

  // ── submitForPayment ──
  let p = await svc.submitForPayment(LID.draftSellerA, 1);
  check('incomplete draft cannot submit', !p.ok && p.error.code === 'VALIDATION_ERROR' && (p.error.fields?.length ?? 0) > 0);
  p = await svc.submitForPayment(draft.id, 1);
  check('stale submit CONFLICT', !p.ok && p.error.code === 'CONFLICT');
  as(U.unverified);
  const uDraft = (await svc.getOwnListings());
  const uId = uDraft.ok ? uDraft.data[0].id : '';
  p = await svc.submitForPayment(uId, 1);
  check('unverified cannot submit', !p.ok && p.error.code === 'UNVERIFIED');
  as(U.sellerA);
  p = await svc.submitForPayment(draft.id, 2);
  check('submit -> pendingPayment', p.ok && p.data.publicationStatus === 'pendingPayment' && p.data.revision === 2);
  s = await svc.search({ keyword: '統計學' });
  check('pending not in search', s.ok && s.data.length === 0);

  // ── publishPaidDraft ──
  let pub = await svc.publishPaidDraft(draft.id, 'order-1');
  check('unpaid -> PAYMENT_REQUIRED', !pub.ok && pub.error.code === 'PAYMENT_REQUIRED');
  paid.add(`${draft.id}|order-1|2`);
  as(U.sellerB);
  pub = await svc.publishPaidDraft(draft.id, 'order-1');
  check('non-owner cannot publish', !pub.ok && pub.error.code === 'NOT_FOUND');
  as(U.sellerA);
  // 付款後又編輯：revision 3，回到 draft，舊訂單不能發布
  const afterPayEdit = await svc.saveDraft({ ...baseInput(), id: draft.id, priceTwd: 260 }, 2);
  check('edit pending -> draft rev3', afterPayEdit.ok && afterPayEdit.data.publicationStatus === 'draft' && afterPayEdit.data.revision === 3);
  pub = await svc.publishPaidDraft(draft.id, 'order-1');
  check('old order cannot publish new revision', !pub.ok && pub.error.code === 'CONFLICT');
  await svc.submitForPayment(draft.id, 3);
  pub = await svc.publishPaidDraft(draft.id, 'order-1');
  check('old order rev2 vs rev3 -> PAYMENT_REQUIRED', !pub.ok && pub.error.code === 'PAYMENT_REQUIRED');
  paid.add(`${draft.id}|order-2|3`);
  pub = await svc.publishPaidDraft(draft.id, 'order-2');
  check('publish ok', pub.ok && pub.data.publicationStatus === 'published' && pub.data.revision === 3);
  const callsBefore = entitlementCalls;
  const again = await svc.publishPaidDraft(draft.id, 'order-2');
  check('idempotent same order', again.ok && again.data.id === draft.id && entitlementCalls === callsBefore);
  const other = await svc.publishPaidDraft(draft.id, 'order-9');
  check('other order CONFLICT', !other.ok && other.error.code === 'CONFLICT');
  s = await svc.search({ keyword: '統計學', teacherName: '王示範', academicYear: 115, semester: 'first', edition: '第3版' });
  check('published now searchable', s.ok && s.data.length === 1 && s.data[0].id === draft.id);

  // 付款確認期間被修改
  const d2 = await svc.saveDraft(baseInput());
  if (!d2.ok) throw new Error('stop2');
  await svc.submitForPayment(d2.data.id, 1);
  paid.add(`${d2.data.id}|order-r|1`);
  const racing = createCatalogService(
    {
      getCurrentUser: async () => ok(current),
      getPaidEntitlement: async () => {
        await svc.saveDraft({ ...baseInput(), id: d2.data.id, priceTwd: 111 });
        return ok({ paid: true });
      },
    },
    { storage: createStorage('catalog', { backend }) },
  );
  pub = await racing.publishPaidDraft(d2.data.id, 'order-r');
  check('edit during payment check -> CONFLICT', !pub.ok && pub.error.code === 'CONFLICT');

  // ── reset ──
  const r = await svc.resetDemoData();
  const afterReset = await svc.getOwnListings();
  check('reset restores fixtures', r.ok && afterReset.ok && afterReset.data.length === 3);

  // 毀損資料
  backend.setItem('rebook:v1:catalog:listings', '{oops');
  s = await svc.search({});
  check('corrupt -> STORAGE_ERROR', !s.ok && s.error.code === 'STORAGE_ERROR');
  return summary();
}
