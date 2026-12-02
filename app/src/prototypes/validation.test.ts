import { describe, expect, it } from 'vitest';
import type { CourseUse } from '../contracts';
import { validateForPublish } from './validation';

const use = (over: Partial<CourseUse> = {}): CourseUse => ({ id: 'u', teacherName: '林虛構', courseName: '經濟學', academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '', ...over });
const base = { title: 'Econ', edition: '8th edition', author: '', description: '', priceTwd: 900, courseUses: [use()], chapterConditions: [], chapterDisclosure: 'unknown' as const, totalChapters: null, defects: [] };

describe('validateForPublish (contract publish rules)', () => {
  it('passes a minimal valid listing with explicit no-defects', () => {
    expect(validateForPublish(base, { noKnownDefects: true })).toEqual({});
  });
  it('requires title, edition, positive integer price, course record and defects choice', () => {
    const e = validateForPublish({ ...base, title: ' ', edition: '', priceTwd: 0, courseUses: [] }, { noKnownDefects: false });
    expect(Object.keys(e).sort()).toEqual(['courseUses', 'defects', 'edition', 'price', 'title']);
  });
  it('rejects print-year style academic year and edition mismatch', () => {
    const e = validateForPublish({ ...base, courseUses: [use({ academicYear: 2026, edition: '9th edition' })] }, { noKnownDefects: true });
    expect(e['course.0.academicYear']).toMatch(/ROC/);
    expect(e['course.0.edition']).toMatch(/match/);
  });
  it('complete disclosure needs every chapter 1..N; duplicates rejected', () => {
    const ch = (n: number) => ({ chapterNumber: n, chapterTitle: '', highlighting: 'none' as const, exercises: 'blank' as const, notes: 'none' as const, noteText: '', photoUrls: [] });
    const e = validateForPublish({ ...base, chapterDisclosure: 'complete', totalChapters: 3, chapterConditions: [ch(1), ch(1)] }, { noKnownDefects: true });
    expect(e['chapter.1.chapterNumber']).toMatch(/twice/);
    expect(e.chapters).toMatch(/Missing: 2, 3/);
  });
});
