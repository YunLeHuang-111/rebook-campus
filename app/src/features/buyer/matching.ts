/**
 * Buyer-side matching helpers (4 號). 權威搜尋在 5 號 catalog.search；這裡只用來：
 * 1) 在卡片／詳情標出「是哪一筆 CourseUse 命中」，
 * 2) 偵測服務回傳的結果沒有任何單一 CourseUse 同時符合全部課程條件（顯示警示而非假裝精準）。
 * 規則與 PARALLEL_CONTRACT「搜尋」一致：trim、不分大小寫、多條件 AND、且必須同一筆 CourseUse。
 * 文字欄（老師、課程）採「包含」；科系、學年度、學期為完全相等；版次為正規化後完全相等。
 */
import { semesterMatches, type CourseUse, type Listing, type Result, type SearchQuery, type Services } from '../../contracts';
import { getDepartment } from '../../reference/nccu';

/**
 * 買家端查詢：契約的 SearchQuery，再加 4 號的學院／科系篩選。
 * 科系欄位是 CourseUse 的選填補充（5 號已於 2026-12-03 確認），不送進 catalog.search。
 */
export interface BuyerQuery extends SearchQuery {
  college?: string;
  department?: string;
}

/** 拆出契約內的條件交給 catalog.search；學院／科系在回傳結果上以「同一筆 CourseUse」再過濾 */
export function toCatalogQuery(q: BuyerQuery): SearchQuery {
  const { college: _college, department: _department, ...rest } = q;
  return rest;
}

/**
 * 所有買家頁的搜尋入口。權威搜尋在 5 號 catalog.search；
 * 有學院／科系條件時，結果必須有「一筆」CourseUse 同時符合科系與其他課程條件（不拼湊兩筆紀錄）。
 */
export async function searchListings(services: Services, q: BuyerQuery): Promise<Result<Listing[]>> {
  const r = await services.catalog.search(toCatalogQuery(q));
  if (!r.ok || !(norm(q.college) || norm(q.department))) return r;
  return { ok: true, data: r.data.filter((l) => findMatchingCourseUse(l, q) !== null) };
}

export function norm(s: string | undefined | null): string {
  return (s ?? '').trim().toLocaleLowerCase();
}

/** True when the query has any CourseUse-level condition. */
export function hasCourseConditions(q: BuyerQuery): boolean {
  return Boolean(norm(q.college) || norm(q.department) || norm(q.teacherName) || norm(q.courseName) || q.academicYear !== undefined || q.semester || norm(q.edition));
}

/** Does this single CourseUse satisfy ALL course-level conditions? */
export function courseUseMatches(use: CourseUse, q: BuyerQuery): boolean {
  const teacher = norm(q.teacherName);
  const course = norm(q.courseName);
  const edition = norm(q.edition);
  const department = norm(q.department);
  if (department && norm(use.department) !== department) return false;
  const college = norm(q.college);
  if (college && getDepartment(use.department)?.collegeId !== college) return false;
  if (teacher && !norm(use.teacherName).includes(teacher)) return false;
  if (course && !norm(use.courseName).includes(course)) return false;
  if (q.academicYear !== undefined && use.academicYear !== q.academicYear) return false;
  if (q.semester && !semesterMatches(use.semester, q.semester)) return false;
  if (edition && norm(use.edition) !== edition) return false;
  return true;
}

/** The CourseUse that matches every course-level condition, or null. Never mixes two records. */
export function findMatchingCourseUse(listing: Listing, q: BuyerQuery): CourseUse | null {
  return listing.courseUses.find((u) => courseUseMatches(u, q)) ?? null;
}

function keywordMatches(listing: Listing, keyword: string): boolean {
  const k = norm(keyword);
  if (!k) return true;
  const hay = [listing.title, listing.author, listing.edition, ...listing.courseUses.flatMap((u) => [u.teacherName, u.courseName])];
  return hay.some((h) => norm(h).includes(k));
}

/** Full predicate used by tests (mirrors 5's matchesQuery + 4's department filter). 5's catalog is authoritative. */
export function listingMatchesQuery(listing: Listing, q: BuyerQuery): boolean {
  if (listing.publicationStatus !== 'published') return false;
  if (!keywordMatches(listing, q.keyword ?? '')) return false;
  if (q.minPrice !== undefined && (listing.priceTwd === null || listing.priceTwd < q.minPrice)) return false;
  if (q.maxPrice !== undefined && (listing.priceTwd === null || listing.priceTwd > q.maxPrice)) return false;
  if (q.tradeStatus && listing.tradeStatus !== q.tradeStatus) return false;
  if (norm(q.edition) && norm(listing.edition) !== norm(q.edition)) return false;
  if (hasCourseConditions(q) && !findMatchingCourseUse(listing, q)) return false;
  return true;
}
