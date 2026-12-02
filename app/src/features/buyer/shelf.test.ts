import { describe, expect, it } from 'vitest';
import { FIXTURE_IDS } from '../../fixtures';
import { getSeedListings } from '../../app/demoShelf';
import { COLLEGES, DEPARTMENTS, normalizeCourseName } from '../../reference/nccu';
import { listingMatchesQuery } from './matching';
import { mostListedCourses, shelvesForDepartment } from './shelf';

const L = FIXTURE_IDS.listings;
const all = getSeedListings();
const published = all.filter((l) => l.publicationStatus === 'published');

describe('NCCU reference data', () => {
  it('has 12 colleges and 43 bachelor units (49 in the source counts 學籍分組 separately), every department in a known college, unique ids', () => {
    expect(COLLEGES).toHaveLength(12);
    expect(DEPARTMENTS).toHaveLength(43);
    expect(new Set(DEPARTMENTS.map((d) => d.id)).size).toBe(DEPARTMENTS.length);
    for (const d of DEPARTMENTS) expect(COLLEGES.some((c) => c.id === d.collegeId), d.id).toBe(true);
  });
  it('normalizes course numbering so 中級會計學（一） matches 中級會計學', () => {
    expect(normalizeCourseName('中級會計學（一）')).toBe(normalizeCourseName('中級會計學'));
    expect(normalizeCourseName('個體經濟學(上下)')).toBe('個體經濟學');
  });
});

describe('department shelves', () => {
  it('ECON required shelves follow the course map and include books of each course', () => {
    const { required } = shelvesForDepartment('econ', published);
    expect(required.map((s) => s.courseName)).toEqual(['經濟學', '微積分', '個體經濟學', '統計學', '總體經濟學']);
    expect(required.find((s) => s.courseName === '個體經濟學')!.items.map((i) => i.listing.id)).toEqual([L.micro5SellerA, 'demo-econ-micro']);
  });
  it('seller-reported non-required courses go to elective; empty required courses stay listed', () => {
    const { elective, required } = shelvesForDepartment('mis', published);
    expect(elective.map((s) => s.courseName)).toEqual(['Python 資料分析']);
    expect(required.some((s) => s.courseName === '管理學' && s.items.length === 0)).toBe(true);
  });
  it('accounting: numbered required names match; 5 號 會計學（一） demo books are electives', () => {
    const { required, elective } = shelvesForDepartment('acct', published);
    expect(required.find((s) => s.courseName === '中級會計學')!.items.length).toBe(1);
    expect(elective.find((s) => s.courseName === '會計學（一）')!.items.length).toBe(3);
  });
  it('drafts never appear on shelves', () => {
    const { required } = shelvesForDepartment('econ', published);
    expect(required.flatMap((s) => s.items.map((i) => i.listing.id))).not.toContain(L.pendingSellerB);
  });
  it('popular = most listings; 會計學（一） first', () => {
    expect(mostListedCourses(published)[0].courseName).toBe('會計學（一）');
  });
});

describe('college / department search', () => {
  const ids = (q: Parameters<typeof listingMatchesQuery>[1]) => all.filter((l) => listingMatchesQuery(l, q)).map((l) => l.id).sort();
  it('college=science returns psychology books only', () => {
    const r = ids({ college: 'science' });
    expect(r.length).toBe(3);
    expect(r.every((id) => id.startsWith('demo-psy'))).toBe(true);
  });
  it('department + teacher + term must be the same record', () => {
    expect(ids({ department: 'econ', teacherName: '王示範' })).toEqual(['demo-econ-macro', 'demo-econ-micro']);
    expect(ids({ department: 'econ', teacherName: '陳範例', academicYear: 115 })).toEqual([L.micro5SellerA]);
    expect(ids({ department: 'acct', teacherName: '陳範例', academicYear: 115 })).toEqual([L.accounting14SellerA]);
  });
});
