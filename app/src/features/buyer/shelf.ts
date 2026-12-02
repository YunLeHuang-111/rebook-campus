/** 書架分組邏輯（純函式，可測）：依科系的必修／選修課程，把商品分到課程底下。 */
import type { CourseUse, Listing } from '../../contracts';
import { isRequiredCourse, normalizeCourseName, requiredCoursesOf } from '../../reference/nccu';

export interface CourseShelf {
  key: string;
  /** 顯示課名：必修清單的正式課名，否則用賣家填的課名 */
  courseName: string;
  required: boolean;
  items: { listing: Listing; use: CourseUse }[];
}

/** 同一本書在同系的同一門課只出現一次；跨課可出現在多門課底下。 */
export function shelvesForDepartment(departmentId: string, listings: Listing[]): { required: CourseShelf[]; elective: CourseShelf[] } {
  const list = requiredCoursesOf(departmentId);
  const map = new Map<string, CourseShelf>();
  for (const name of list?.courses ?? []) {
    const key = normalizeCourseName(name);
    map.set(key, { key, courseName: name, required: true, items: [] });
  }
  for (const listing of listings) {
    for (const use of listing.courseUses) {
      if ((use.department ?? '').toLowerCase() !== departmentId || !use.courseName.trim()) continue;
      const key = normalizeCourseName(use.courseName);
      let shelf = map.get(key);
      if (!shelf) {
        shelf = { key, courseName: use.courseName.trim(), required: isRequiredCourse(departmentId, use.courseName), items: [] };
        map.set(key, shelf);
      }
      if (!shelf.items.some((i) => i.listing.id === listing.id)) shelf.items.push({ listing, use });
    }
  }
  const all = [...map.values()];
  return { required: all.filter((s) => s.required), elective: all.filter((s) => !s.required) };
}

/** 「熱門課程」= 目前刊登數最多的課程（誠實定義，非瀏覽量）。 */
export function mostListedCourses(listings: Listing[], limit = 8): (CourseShelf & { departmentId: string })[] {
  const map = new Map<string, CourseShelf & { departmentId: string }>();
  for (const listing of listings) {
    for (const use of listing.courseUses) {
      const dept = (use.department ?? '').toLowerCase();
      if (!dept || !use.courseName.trim()) continue;
      const key = `${dept}::${normalizeCourseName(use.courseName)}`;
      let shelf = map.get(key);
      if (!shelf) {
        shelf = { key, departmentId: dept, courseName: use.courseName.trim(), required: isRequiredCourse(dept, use.courseName), items: [] };
        map.set(key, shelf);
      }
      if (!shelf.items.some((i) => i.listing.id === listing.id)) shelf.items.push({ listing, use });
    }
  }
  return [...map.values()]
    .sort((a, b) => b.items.length - a.items.length || a.courseName.localeCompare(b.courseName, 'zh-Hant'))
    .slice(0, limit);
}

export function countByDepartment(listings: Listing[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of listings) {
    const depts = new Set(l.courseUses.map((u) => (u.department ?? '').toLowerCase()).filter(Boolean));
    for (const d of depts) m.set(d, (m.get(d) ?? 0) + 1);
  }
  return m;
}
