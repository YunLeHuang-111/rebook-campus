/** BuyerQuery ⇄ URL query string, so filters survive back/forward and reload (T09). */
import type { Semester, TradeStatus } from '../../contracts';
import type { BuyerQuery } from './matching';

const SEMESTERS: Semester[] = ['first', 'second', 'fullYear', 'summer'];
const STATUSES: TradeStatus[] = ['available', 'reserved', 'sold'];

function posInt(v: string | null, min: number, max: number): number | undefined {
  if (v === null || v.trim() === '') return undefined;
  if (!/^\d+$/.test(v.trim())) return undefined;
  const n = Number(v);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : undefined;
}

function text(v: string | null): string | undefined {
  const t = (v ?? '').trim();
  return t ? t.slice(0, 200) : undefined;
}

export function parseSearchQuery(search: string): BuyerQuery {
  const p = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const q: BuyerQuery = {};
  const keyword = text(p.get('q'));
  const department = text(p.get('dept'));
  const college = text(p.get('college'));
  const teacherName = text(p.get('teacher'));
  const courseName = text(p.get('course'));
  const edition = text(p.get('edition'));
  const academicYear = posInt(p.get('year'), 1, 999);
  const semester = p.get('semester') as Semester | null;
  const tradeStatus = p.get('status') as TradeStatus | null;
  const minPrice = posInt(p.get('min'), 0, 999999);
  const maxPrice = posInt(p.get('max'), 0, 999999);
  if (keyword) q.keyword = keyword;
  if (department) q.department = department;
  if (college) q.college = college;
  if (teacherName) q.teacherName = teacherName;
  if (courseName) q.courseName = courseName;
  if (edition) q.edition = edition;
  if (academicYear !== undefined) q.academicYear = academicYear;
  if (semester && SEMESTERS.includes(semester)) q.semester = semester;
  if (tradeStatus && STATUSES.includes(tradeStatus)) q.tradeStatus = tradeStatus;
  if (minPrice !== undefined) q.minPrice = minPrice;
  if (maxPrice !== undefined) q.maxPrice = maxPrice;
  return q;
}

export function searchQueryToString(q: BuyerQuery): string {
  const p = new URLSearchParams();
  if (q.keyword?.trim()) p.set('q', q.keyword.trim());
  if (q.college?.trim()) p.set('college', q.college.trim());
  if (q.department?.trim()) p.set('dept', q.department.trim());
  if (q.teacherName?.trim()) p.set('teacher', q.teacherName.trim());
  if (q.courseName?.trim()) p.set('course', q.courseName.trim());
  if (q.academicYear !== undefined) p.set('year', String(q.academicYear));
  if (q.semester) p.set('semester', q.semester);
  if (q.edition?.trim()) p.set('edition', q.edition.trim());
  if (q.minPrice !== undefined) p.set('min', String(q.minPrice));
  if (q.maxPrice !== undefined) p.set('max', String(q.maxPrice));
  if (q.tradeStatus) p.set('status', q.tradeStatus);
  const s = p.toString();
  return s ? `?${s}` : '';
}

export function searchPath(q: BuyerQuery): string {
  return `/search${searchQueryToString(q)}`;
}

const LAST_QUERY_KEY = 'rebook.buyer.lastQuery'; // 4 號自己的 sessionStorage key

/** Remember the last search so the detail page can highlight the matching course record. */
export function rememberLastQuery(q: BuyerQuery): void {
  try { sessionStorage.setItem(LAST_QUERY_KEY, JSON.stringify(q)); } catch { /* ignore */ }
}

export function readLastQuery(): BuyerQuery {
  try {
    const raw = sessionStorage.getItem(LAST_QUERY_KEY);
    return raw ? parseSearchQuery(searchQueryToString(JSON.parse(raw) as BuyerQuery)) : {};
  } catch {
    return {};
  }
}
