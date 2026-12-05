import { describe, expect, it } from 'vitest';
import { FIXTURE_IDS, getDemoUsers } from '../fixtures';
import { createCatalogService } from './catalog';
import { createMemoryBackend, createStorage } from './storage';
import { ok, type DraftInput, type Listing, type Result, type User } from '../contracts';

const U = FIXTURE_IDS.users;
const users = new Map(getDemoUsers().map((u) => [u.id, u] as const));
const data = <T,>(r: Result<T>): T => { if (!r.ok) throw new Error(`${r.error.code} ${r.error.message}`); return r.data; };

function setup() {
  let current: User | null = users.get(U.sellerA)!;
  let t = Date.parse('2026-12-05T00:00:00Z');
  let n = 0;
  const svc = createCatalogService(
    { getCurrentUser: async () => ok(current), getPaidEntitlement: async () => ok({ paid: true }) },
    { storage: createStorage('catalog', { backend: createMemoryBackend() }), now: () => new Date((t += 1000)), newId: (p) => `${p}-t${++n}` },
  );
  return { svc, as: (id: string | null) => { current = id ? users.get(id)! : null; } };
}

/** 編輯時表單會帶回原本的用書紀錄 ID */
const same = (l: Listing): Partial<DraftInput> => ({ id: l.id, courseUses: l.courseUses.map((c) => ({ id: c.id, teacherName: c.teacherName, courseName: c.courseName, academicYear: c.academicYear, semester: c.semester, sourceNote: c.sourceNote })) });
const input = (over: Partial<DraftInput> = {}): DraftInput => ({
  title: '統計學（示範）', author: '假作者', edition: '第3版', priceTwd: 300, description: '', coverUrl: null,
  courseUses: [{ teacherName: '王示範', courseName: '統計學', academicYear: 115, semester: 'first', sourceNote: '' }],
  chapterConditions: [{ chapterNumber: 1, chapterTitle: 'A', highlighting: 'some', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [] }],
  chapterDisclosure: 'partial', totalChapters: 8, defects: [], noKnownDefects: true, ...over,
});

async function publish(svc: ReturnType<typeof setup>['svc']): Promise<Listing> {
  const d = data(await svc.saveDraft(input()));
  data(await svc.submitForPayment(d.id, d.revision));
  return data(await svc.publishPaidDraft(d.id, 'order-1'));
}

describe('editing a published listing', () => {
  it('updates the content without unpublishing or another fee', async () => {
    const { svc } = setup();
    const pub = await publish(svc);
    data(await svc.setTradeStatus(pub.id, 'reserved'));
    const before = data(await svc.getListing(pub.id));
    const after = data(await svc.updatePublishedListing!(pub.id, input({ ...same(before), description: '第三章有少量劃記', priceTwd: 250 }), before.revision));
    expect(after).toMatchObject({ description: '第三章有少量劃記', priceTwd: 250, publicationStatus: 'published', tradeStatus: 'reserved', revision: before.revision + 1 });
    expect(after.courseUses[0].id).toBe(before.courseUses[0].id); // 用書紀錄 ID 保留
    expect(data(await svc.search({ keyword: '統計學' })).map((l) => l.priceTwd)).toEqual([250]);
    // 同一筆訂單再呼叫發布仍是冪等
    expect(data(await svc.publishPaidDraft(pub.id, 'order-1')).priceTwd).toBe(250);
  });

  it('runs the full publish checks and guards revision, owner, drafts and sold books', async () => {
    const { svc, as } = setup();
    const pub = await publish(svc);
    const bad = await svc.updatePublishedListing!(pub.id, input({ ...same(pub), priceTwd: null }), pub.revision);
    expect(!bad.ok && bad.error.code).toBe('VALIDATION_ERROR');
    const stale = await svc.updatePublishedListing!(pub.id, input({ ...same(pub), priceTwd: 1 }), pub.revision - 1);
    expect(!stale.ok && stale.error.code).toBe('CONFLICT');
    // 書名、作者、版次刊登後不能改（避免付一次上架費換成另一本書）
    for (const over of [{ title: '另一本書' }, { author: '別人' }, { edition: '第4版' }]) {
      const locked = await svc.updatePublishedListing!(pub.id, input({ ...same(pub), ...over, priceTwd: 100 }), pub.revision);
      expect(!locked.ok && [locked.error.code, locked.error.fields?.map((f) => f.field)]).toEqual(['VALIDATION_ERROR', Object.keys(over)]);
    }
    expect(data(await svc.getListing(pub.id)).priceTwd).toBe(300);
    // 內容沒變：不加 revision
    expect(data(await svc.updatePublishedListing!(pub.id, input(same(pub)), pub.revision)).revision).toBe(pub.revision);

    const draft = data(await svc.saveDraft(input({ title: '草稿' })));
    const notPub = await svc.updatePublishedListing!(draft.id, input({ id: draft.id }), draft.revision);
    expect(!notPub.ok && notPub.error.code).toBe('CONFLICT');
    // 已發布的書仍不能用 saveDraft 改
    expect((await svc.saveDraft(input({ id: pub.id, title: 'y' }), pub.revision)).ok).toBe(false);

    as(U.sellerB);
    const other = await svc.updatePublishedListing!(pub.id, input({ id: pub.id, title: 'hack' }), pub.revision);
    expect(!other.ok && other.error.code).toBe('FORBIDDEN');
    as(U.unverified);
    expect((await svc.updatePublishedListing!(pub.id, input({ id: pub.id, title: 'hack' }), pub.revision)).ok).toBe(false);

    as(U.sellerA);
    data(await svc.setTradeStatus(pub.id, 'sold'));
    const sold = await svc.updatePublishedListing!(pub.id, input({ id: pub.id, title: 'z' }), pub.revision);
    expect(!sold.ok && sold.error.code).toBe('CONFLICT');
  });
});

describe('unlisting and relisting', () => {
  it('hides the book from search and others, keeps content, and relists for free', async () => {
    const { svc, as } = setup();
    const pub = await publish(svc);
    data(await svc.setTradeStatus(pub.id, 'reserved'));
    const off = data(await svc.unlistListing!(pub.id));
    expect(off).toMatchObject({ publicationStatus: 'unlisted', tradeStatus: 'reserved', title: pub.title, revision: pub.revision });
    expect(data(await svc.search({ keyword: '統計學' }))).toEqual([]);
    expect(data(await svc.getListing(pub.id)).publicationStatus).toBe('unlisted'); // 賣家本人看得到
    // 下架中不能編輯，也不能走付款
    expect((await svc.updatePublishedListing!(pub.id, input({ ...same(pub), priceTwd: 1 }), pub.revision)).ok).toBe(false);
    expect((await svc.saveDraft(input({ ...same(pub), priceTwd: 1 }), pub.revision)).ok).toBe(false);
    expect((await svc.submitForPayment(pub.id, pub.revision)).ok).toBe(false);

    as(U.sellerB);
    const hidden = await svc.getListing(pub.id);
    expect(!hidden.ok && hidden.error.code).toBe('NOT_FOUND');
    expect((await svc.unlistListing!(pub.id)).ok).toBe(false);
    expect((await svc.relistListing!(pub.id)).ok).toBe(false);

    as(U.sellerA);
    const back = data(await svc.relistListing!(pub.id));
    expect(back).toMatchObject({ publicationStatus: 'published', tradeStatus: 'reserved', revision: pub.revision });
    expect(data(await svc.search({ keyword: '統計學' })).map((l) => l.id)).toEqual([pub.id]);
    // 草稿不能下架；已發布的不能「重新上架」
    const draft = data(await svc.saveDraft(input({ title: '草稿' })));
    expect((await svc.unlistListing!(draft.id)).ok).toBe(false);
    expect(data(await svc.relistListing!(pub.id)).publicationStatus).toBe('published');
  });
});
