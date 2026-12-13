/**
 * 商品目錄服務（5 號）
 *
 * 實作 contracts.ts 的 CatalogService。資料存在 storage 的 catalog namespace：
 * - listings：Listing[]（含草稿、待付款、已發布）
 * - publications：每件已發布商品是用哪一筆訂單、哪個 revision 發布的，用於冪等判斷
 *
 * 身分一律由 deps.getCurrentUser 取得，不信任頁面傳入的 sellerId。
 * 本機示範：使用者可自行修改儲存資料，這裡的檢查不是正式安全機制。
 */

import {
  isVerified,
  LISTING_LIMITS as Lim,
  SEMESTERS,
  semesterMatches,
  canTransitionTradeStatus,
  err,
  ok,
  type CatalogDeps,
  type CatalogService,
  type ChapterCondition,
  type CourseUse,
  type DraftInput,
  type FieldIssue,
  type Id,
  type Listing,
  type Result,
  type SearchQuery,
  type TradeStatus,
  type User,
} from '../contracts';
import { getDemoListings } from '../fixtures';
import { charLength, collectChapterIssues, validateForPublish } from './listingValidation';
import { createStorage, type ScopedStorage } from './storage';

const KEY_LISTINGS = 'listings';
const KEY_PUBLICATIONS = 'publications';

interface PublicationRecord {
  orderId: Id;
  revision: number;
  publishedAt: string;
}
type Publications = Record<Id, PublicationRecord>;

export interface CatalogOptions {
  storage?: ScopedStorage;
  now?: () => Date;
  newId?: (prefix: string) => string;
  /** App 可注入額外示範商品；首次寫入／重設使用，預設 getDemoListings。 */
  seedListings?: () => Listing[];
}

export interface CatalogServiceImpl extends CatalogService {
  /** 清除 catalog namespace 並重新寫入示範資料（給「重設示範資料」按鈕） */
  resetDemoData(): Promise<Result<void>>;
  /** false 代表資料只在記憶體，重新整理會遺失；UI 應提示 */
  readonly isPersistent: boolean;
}

// ───────────────────────── 小工具 ─────────────────────────

/** 搜尋比對用：全形轉半形、去頭尾空白、合併空白、不分大小寫 */
export function normalizeText(s: string): string {
  return s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function defaultNewId(prefix: string): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  const rand = c?.randomUUID ? c.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

const isBlank = (v: string | undefined): v is undefined | '' => v === undefined || v.trim() === '';

/** 這些欄位相同代表草稿內容沒變，不加 revision */
function contentKey(l: Listing): string {
  const { title, author, edition, priceTwd, description, coverUrl, courseUses, chapterConditions, chapterDisclosure, totalChapters, defects, noKnownDefects } = l;
  return JSON.stringify({ title, author, edition, priceTwd, description, coverUrl, courseUses, chapterConditions, chapterDisclosure, totalChapters, defects, noKnownDefects });
}

// ───────────────────────── 搜尋 ─────────────────────────

/**
 * 老師、課程、學年度、學期、版次必須同時符合「同一筆」CourseUse。
 * 老師／課程為正規化後包含比對；版次為正規化後完全相同；學年度／學期完全相同。
 */
export function matchesQuery(l: Listing, q: SearchQuery): boolean {
  if (!isBlank(q.keyword)) {
    const kw = normalizeText(q.keyword);
    const haystack = [l.title, l.author, l.edition, ...l.courseUses.flatMap((c) => [c.teacherName, c.courseName])].map(normalizeText);
    if (!haystack.some((h) => h.includes(kw))) return false;
  }
  if (q.tradeStatus && l.tradeStatus !== q.tradeStatus) return false;
  if (q.minPrice !== undefined && (l.priceTwd === null || l.priceTwd < q.minPrice)) return false;
  if (q.maxPrice !== undefined && (l.priceTwd === null || l.priceTwd > q.maxPrice)) return false;

  const teacher = isBlank(q.teacherName) ? null : normalizeText(q.teacherName);
  const course = isBlank(q.courseName) ? null : normalizeText(q.courseName);
  const edition = isBlank(q.edition) ? null : normalizeText(q.edition);
  const hasCourseFilter = teacher !== null || course !== null || q.academicYear !== undefined || q.semester !== undefined;

  if (edition !== null && normalizeText(l.edition) !== edition) return false;
  if (!hasCourseFilter) return true;

  return l.courseUses.some(
    (c) =>
      (teacher === null || normalizeText(c.teacherName).includes(teacher)) &&
      (course === null || normalizeText(c.courseName).includes(course)) &&
      (q.academicYear === undefined || c.academicYear === q.academicYear) &&
      (q.semester === undefined || semesterMatches(c.semester, q.semester)) &&
      (edition === null || normalizeText(c.edition) === edition),
  );
}

function validateQuery(q: SearchQuery): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const priceOk = (n: number | undefined) => n === undefined || (Number.isInteger(n) && n >= 0);
  if (!priceOk(q.minPrice)) issues.push({ field: 'minPrice', message: '最低價需為 0 以上整數' });
  if (!priceOk(q.maxPrice)) issues.push({ field: 'maxPrice', message: '最高價需為 0 以上整數' });
  if (q.minPrice !== undefined && q.maxPrice !== undefined && q.minPrice > q.maxPrice)
    issues.push({ field: 'maxPrice', message: '最高價不能低於最低價' });
  if (q.academicYear !== undefined && !Number.isInteger(q.academicYear))
    issues.push({ field: 'academicYear', message: '學年度需為整數（民國年）' });
  if (q.semester !== undefined && !SEMESTERS.includes(q.semester)) issues.push({ field: 'semester', message: '學期不正確' });
  return issues;
}

// ───────────────────────── 草稿輸入檢查（寬鬆：可不完整，但不能存入錯誤格式） ─────────────────────────

function collectDraftIssues(input: DraftInput): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const add = (field: string, message: string) => issues.push({ field, message });
  const tooLong = (field: string, v: string, max: number, label: string) => {
    if (charLength(v.trim()) > max) add(field, `${label}最多 ${max} 字`);
  };

  tooLong('title', input.title, Lim.titleMax, '書名');
  tooLong('edition', input.edition, Lim.editionMax, '版次');
  tooLong('author', input.author, Lim.authorMax, '作者');
  tooLong('description', input.description, Lim.descriptionMax, '描述');

  if (input.priceTwd !== null && !(Number.isInteger(input.priceTwd) && input.priceTwd >= Lim.priceMin && input.priceTwd <= Lim.priceMax))
    add('priceTwd', `書價需為 ${Lim.priceMin}–${Lim.priceMax} 的整數（新台幣）`);

  if (input.courseUses.length > Lim.courseUsesMax) add('courseUses', `老師用書紀錄最多 ${Lim.courseUsesMax} 筆`);
  input.courseUses.forEach((cu, i) => {
    const p = `courseUses.${i}`;
    tooLong(`${p}.teacherName`, cu.teacherName, Lim.teacherNameMax, '老師姓名');
    tooLong(`${p}.courseName`, cu.courseName, Lim.courseNameMax, '課程名稱');
    tooLong(`${p}.sourceNote`, cu.sourceNote, Lim.sourceNoteMax, '來源說明');
    if (cu.academicYear !== null && !(Number.isInteger(cu.academicYear) && cu.academicYear >= Lim.academicYearMin && cu.academicYear <= Lim.academicYearMax))
      add(`${p}.academicYear`, `學年度需為民國 ${Lim.academicYearMin}–${Lim.academicYearMax} 的整數（不是出版年）`);
    if (cu.semester !== null && !SEMESTERS.includes(cu.semester)) add(`${p}.semester`, '學期不正確');
  });

  if (input.totalChapters !== null && !(Number.isInteger(input.totalChapters) && input.totalChapters >= Lim.chapterNumberMin && input.totalChapters <= Lim.chapterNumberMax))
    add('totalChapters', `總章數需為 ${Lim.chapterNumberMin}–${Lim.chapterNumberMax} 的整數`);
  issues.push(...collectChapterIssues(input.chapterConditions, input.totalChapters));

  if (input.defects.length > Lim.defectsMax) add('defects', `瑕疵最多列 ${Lim.defectsMax} 項`);
  input.defects.forEach((d, i) => tooLong(`defects.${i}`, d, Lim.defectTextMax, '每項瑕疵'));
  return issues;
}

function normalizeChapter(c: ChapterCondition): ChapterCondition {
  return {
    chapterNumber: c.chapterNumber,
    chapterTitle: c.chapterTitle.trim(),
    highlighting: c.highlighting,
    exercises: c.exercises,
    notes: c.notes,
    noteText: c.noteText.trim(),
    photoUrls: [...c.photoUrls],
  };
}

// ───────────────────────── 服務 ─────────────────────────

export function createCatalogService(deps: CatalogDeps, options: CatalogOptions = {}): CatalogServiceImpl {
  const storage = options.storage ?? createStorage('catalog');
  const now = () => (options.now ? options.now() : new Date()).toISOString();
  const newId = options.newId ?? defaultNewId;

  function loadListings(): Result<Listing[]> {
    const r = storage.seedIfMissing<Listing[]>(KEY_LISTINGS, options.seedListings ?? getDemoListings);
    return r.ok ? ok(r.data.value) : r;
  }

  function saveListings(list: Listing[]): Result<void> {
    return storage.write(KEY_LISTINGS, list);
  }

  function loadPublications(): Result<Publications> {
    const r = storage.read<Publications>(KEY_PUBLICATIONS);
    return r.ok ? ok(r.data ?? {}) : r;
  }

  /** 讀出清單、套用修改並寫回；mutate 回傳錯誤時不寫入 */
  function update(id: Id, mutate: (current: Listing) => Result<Listing>): Result<Listing> {
    const list = loadListings();
    if (!list.ok) return list;
    const idx = list.data.findIndex((l) => l.id === id);
    if (idx < 0) return err('NOT_FOUND', '找不到這件商品');
    const next = mutate(list.data[idx]);
    if (!next.ok) return next;
    if (next.data === list.data[idx]) return next; // 沒有改動
    const copy = [...list.data];
    copy[idx] = next.data;
    const saved = saveListings(copy);
    return saved.ok ? next : saved;
  }

  async function currentUser(): Promise<Result<User>> {
    const r = await deps.getCurrentUser();
    if (!r.ok) return r;
    if (!r.data) return err('UNVERIFIED', '請先選擇示範身分');
    return ok(r.data);
  }

  async function verifiedUser(): Promise<Result<User>> {
    const r = await currentUser();
    if (!r.ok) return r;
    if (!isVerified(r.data.verificationStatus)) return err('UNVERIFIED', '請先完成身分驗證');
    return r;
  }

  /** 讀取本人擁有的商品；不是本人時對未發布草稿回 NOT_FOUND，不洩漏存在與否 */
  function findOwned(list: Listing[], id: Id, user: User): Result<Listing> {
    const l = list.find((x) => x.id === id);
    if (!l) return err('NOT_FOUND', '找不到這件商品');
    if (l.sellerId !== user.id)
      return l.publicationStatus === 'published' ? err('FORBIDDEN', '只有賣家本人可以修改這件商品') : err('NOT_FOUND', '找不到這件商品');
    return ok(l);
  }

  /** 表單輸入 → 商品內容欄位（草稿與已發布修改共用） */
  function fieldsFrom(input: DraftInput, existing: Listing | null) {
    const edition = input.edition.trim();
    const previousCourseUses = new Map((existing?.courseUses ?? []).map((c) => [c.id, c]));
    const courseUses: CourseUse[] = input.courseUses.map((cu) => {
      const keepId = cu.id && previousCourseUses.has(cu.id) ? cu.id : newId('cu');
      return {
        id: keepId,
        teacherName: cu.teacherName.trim(),
        courseName: cu.courseName.trim(),
        academicYear: cu.academicYear,
        semester: cu.semester,
        edition,
        sourceType: 'sellerReported',
        sourceNote: cu.sourceNote.trim(),
        ...(cu.department?.trim() ? { department: cu.department.trim().toLowerCase() } : {}),
      };
    });
    return {
      title: input.title.trim(),
      author: input.author.trim(),
      edition,
      priceTwd: input.priceTwd,
      description: input.description.trim(),
      coverUrl: input.coverUrl && input.coverUrl.trim() ? input.coverUrl.trim() : null,
      courseUses,
      chapterConditions: input.chapterConditions.map(normalizeChapter).sort((a, b) => a.chapterNumber - b.chapterNumber),
      chapterDisclosure: input.chapterDisclosure,
      totalChapters: input.totalChapters,
      defects: input.defects.map((d) => d.trim()),
      noKnownDefects: input.noKnownDefects,
    };
  }

  const service: CatalogServiceImpl = {
    get isPersistent() {
      return storage.isPersistent;
    },

    async search(query) {
      const issues = validateQuery(query);
      if (issues.length) return err('VALIDATION_ERROR', '搜尋條件有誤', issues);
      const list = loadListings();
      if (!list.ok) return list;
      const result = list.data
        .filter((l) => l.publicationStatus === 'published' && matchesQuery(l, query))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return ok(result);
    },

    async getListing(id) {
      const list = loadListings();
      if (!list.ok) return list;
      const l = list.data.find((x) => x.id === id);
      if (!l) return err('NOT_FOUND', '找不到這件商品');
      if (l.publicationStatus === 'published') return ok(l);
      const user = await deps.getCurrentUser();
      if (!user.ok) return user;
      if (user.data && user.data.id === l.sellerId) return ok(l);
      return err('NOT_FOUND', '找不到這件商品');
    },

    async saveDraft(input, expectedRevision, expectedSellerId) {
      const user = await currentUser();
      if (!user.ok) return user;
      if (expectedSellerId !== undefined && user.data.id !== expectedSellerId)
        return err('FORBIDDEN', 'This draft belongs to a different account.');

      const issues = collectDraftIssues(input);
      if (issues.length) return err('VALIDATION_ERROR', `草稿有 ${issues.length} 項格式錯誤`, issues);

      const timestamp = now();
      const buildFields = (existing: Listing | null) => fieldsFrom(input, existing);

      if (!input.id) {
        if (expectedRevision !== undefined) return err('CONFLICT', '新草稿不應帶版本號');
        const list = loadListings();
        if (!list.ok) return list;
        const listing: Listing = {
          id: newId('listing'),
          sellerId: user.data.id,
          ...buildFields(null),
          tradeStatus: 'available',
          publicationStatus: 'draft',
          revision: 1,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        const saved = saveListings([...list.data, listing]);
        return saved.ok ? ok(listing) : saved;
      }

      const list = loadListings();
      if (!list.ok) return list;
      const owned = findOwned(list.data, input.id, user.data);
      if (!owned.ok) return owned;

      return update(input.id, (current) => {
        if (current.publicationStatus === 'published') return err('CONFLICT', '已發布商品目前不能修改內容');
        if (current.publicationStatus === 'unlisted') return err('CONFLICT', '已下架的商品不能修改，請先重新上架');
        if (expectedRevision !== undefined && expectedRevision !== current.revision)
          return err('CONFLICT', '草稿已在其他地方被修改，請重新載入後再編輯');
        const merged: Listing = { ...current, ...buildFields(current) };
        if (contentKey(merged) === contentKey(current)) return ok(current);
        // 內容變更：revision+1；待付款草稿回到 draft，舊訂單不能發布新版本
        return ok({ ...merged, publicationStatus: 'draft', revision: current.revision + 1, updatedAt: timestamp });
      });
    },

    async getOwnListings() {
      const user = await currentUser();
      if (!user.ok) return user;
      const list = loadListings();
      if (!list.ok) return list;
      return ok(list.data.filter((l) => l.sellerId === user.data.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    },

    async setTradeStatus(id, status: TradeStatus) {
      const user = await currentUser();
      if (!user.ok) return user;
      const list = loadListings();
      if (!list.ok) return list;
      const owned = findOwned(list.data, id, user.data);
      if (!owned.ok) return owned;
      return update(id, (current) => {
        if (current.publicationStatus !== 'published') return err('CONFLICT', '商品發布後才能設定交易狀態');
        if (current.tradeStatus === status) return ok(current);
        if (!canTransitionTradeStatus(current.tradeStatus, status))
          return err('CONFLICT', current.tradeStatus === 'sold' ? '已售出商品不能再改狀態' : '不允許這個交易狀態變更');
        return ok({ ...current, tradeStatus: status, updatedAt: now() });
      });
    },

    async submitForPayment(draftId, expectedRevision) {
      const user = await verifiedUser();
      if (!user.ok) return user;
      const list = loadListings();
      if (!list.ok) return list;
      const owned = findOwned(list.data, draftId, user.data);
      if (!owned.ok) return owned;
      return update(draftId, (current) => {
        if (current.publicationStatus === 'published') return err('CONFLICT', '這件商品已經發布');
        if (current.publicationStatus === 'unlisted') return err('CONFLICT', '這件商品已下架，請重新上架');
        if (current.revision !== expectedRevision) return err('CONFLICT', '草稿已被修改，請重新預覽後再付款');
        const valid = validateForPublish(current);
        if (!valid.ok) return valid;
        if (current.publicationStatus === 'pendingPayment') return ok(current);
        return ok({ ...current, publicationStatus: 'pendingPayment', updatedAt: now() });
      });
    },

    async publishPaidDraft(draftId, orderId) {
      const user = await verifiedUser();
      if (!user.ok) return user;
      const list = loadListings();
      if (!list.ok) return list;
      const owned = findOwned(list.data, draftId, user.data);
      if (!owned.ok) return owned;
      const before = owned.data;

      const pubs = loadPublications();
      if (!pubs.ok) return pubs;
      if (before.publicationStatus === 'published') {
        const rec = pubs.data[draftId];
        if (rec && rec.orderId === orderId) return ok(before); // 冪等
        return err('CONFLICT', '這件商品已經用其他訂單發布');
      }
      if (before.publicationStatus !== 'pendingPayment')
        return err('CONFLICT', '草稿在付款後被修改過，這筆訂單不能發布新版本；請重新預覽並確認付款');
      const valid = validateForPublish(before);
      if (!valid.ok) return valid;

      const ent = await deps.getPaidEntitlement(draftId, orderId, before.revision);
      if (!ent.ok) return ent;
      if (!ent.data.paid) return err('PAYMENT_REQUIRED', '這筆訂單尚未完成付款，不能發布');

      // 等待付款確認期間資料可能被改：重新讀取並比對
      const latestList = loadListings();
      if (!latestList.ok) return latestList;
      const latest = latestList.data.find((x) => x.id === draftId);
      if (!latest) return err('NOT_FOUND', '找不到這件商品');
      const pubsNow = loadPublications();
      if (!pubsNow.ok) return pubsNow;
      if (latest.publicationStatus === 'published') {
        const rec = pubsNow.data[draftId];
        return rec && rec.orderId === orderId ? ok(latest) : err('CONFLICT', '這件商品已經用其他訂單發布');
      }
      if (latest.revision !== before.revision || latest.publicationStatus !== 'pendingPayment')
        return err('CONFLICT', '付款確認期間草稿被修改，這筆訂單不能發布新版本');

      // 先寫發布紀錄再改狀態：狀態寫入失敗時可用同一筆訂單重試，不會被誤判為衝突
      const timestamp = now();
      const rec: PublicationRecord = { orderId, revision: latest.revision, publishedAt: timestamp };
      const savedRec = storage.write(KEY_PUBLICATIONS, { ...pubsNow.data, [draftId]: rec });
      if (!savedRec.ok) return savedRec;
      return update(draftId, (current) =>
        ok({ ...current, publicationStatus: 'published', tradeStatus: 'available', updatedAt: timestamp }),
      );
    },

    /**
     * 4 號 2026-12-05：賣家修改已刊登的書（價格、照片、說明、課程紀錄、書況、瑕疵），不用重新刊登或再付上架費。
     * 書名、作者、版次決定「是哪一本書」，刊登後不能改（避免付一次上架費換成另一本書）。
     * 本人、已驗證、已發布、未售出；修改後的內容必須通過完整發布驗證；revision+1，維持發布與交易狀態。
     * 發布紀錄（publications）保留原本的訂單，不受影響。
     */
    async updatePublishedListing(id, input, expectedRevision) {
      const user = await verifiedUser();
      if (!user.ok) return user;
      if (input.id !== undefined && input.id !== id) return err('VALIDATION_ERROR', '商品 ID 不一致');
      const issues = collectDraftIssues(input);
      if (issues.length) return err('VALIDATION_ERROR', `草稿有 ${issues.length} 項格式錯誤`, issues);
      const list = loadListings();
      if (!list.ok) return list;
      const owned = findOwned(list.data, id, user.data);
      if (!owned.ok) return owned;
      return update(id, (current) => {
        if (current.publicationStatus !== 'published') return err('CONFLICT', '這件商品還沒發布，請從草稿編輯');
        if (current.tradeStatus === 'sold') return err('CONFLICT', '已售出商品不能修改內容');
        if (expectedRevision !== current.revision) return err('CONFLICT', '商品已在其他地方被修改，請重新載入後再編輯');
        const merged: Listing = { ...current, ...fieldsFrom(input, current) };
        const locked = (['title', 'author', 'edition'] as const).filter((f) => merged[f] !== current[f]);
        if (locked.length) {
          return err('VALIDATION_ERROR', '刊登後不能修改書名、作者或版次', locked.map((field) => ({ field, message: '刊登後不能修改' })));
        }
        if (contentKey(merged) === contentKey(current)) return ok(current);
        const valid = validateForPublish(merged);
        if (!valid.ok) return valid;
        return ok({ ...merged, revision: current.revision + 1, updatedAt: now() });
      });
    },

    /** 4 號 2026-12-05：下架（搜尋不到、其他人打不開）。內容、交易狀態、發布紀錄都保留，可重新上架。 */
    async unlistListing(id) {
      const user = await currentUser();
      if (!user.ok) return user;
      const list = loadListings();
      if (!list.ok) return list;
      const owned = findOwned(list.data, id, user.data);
      if (!owned.ok) return owned;
      return update(id, (current) => {
        if (current.publicationStatus === 'unlisted') return ok(current);
        if (current.publicationStatus !== 'published') return err('CONFLICT', '只有已發布的商品可以下架');
        return ok({ ...current, publicationStatus: 'unlisted', updatedAt: now() });
      });
    },

    /** 重新上架：內容不變，不用再付上架費（當初已付過） */
    async relistListing(id) {
      const user = await verifiedUser();
      if (!user.ok) return user;
      const list = loadListings();
      if (!list.ok) return list;
      const owned = findOwned(list.data, id, user.data);
      if (!owned.ok) return owned;
      return update(id, (current) => {
        if (current.publicationStatus === 'published') return ok(current);
        if (current.publicationStatus !== 'unlisted') return err('CONFLICT', '只有已下架的商品可以重新上架');
        return ok({ ...current, publicationStatus: 'published', updatedAt: now() });
      });
    },

    async resetDemoData() {
      const cleared = storage.resetNamespace();
      if (!cleared.ok) return cleared;
      const seeded = loadListings();
      return seeded.ok ? ok(undefined) : seeded;
    },
  };

  return service;
}
