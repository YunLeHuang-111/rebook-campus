import { describe, expect, it } from 'vitest';
import type { CourseUse } from '../contracts';
import { formKeyOf, validateForPublish } from './validation';

const use = (over: Partial<CourseUse> = {}): CourseUse => ({ id: 'u', teacherName: '林虛構', courseName: '經濟學', academicYear: 115, semester: 'first', edition: '8th edition', sourceType: 'sellerReported', sourceNote: '', ...over });
const base = { title: 'Econ', edition: '8th edition', author: '', description: '', priceTwd: 900, courseUses: [use()], chapterConditions: [], chapterDisclosure: 'unknown' as const, totalChapters: null, defects: [], noKnownDefects: true };

describe('validateForPublish (form adapter over 5 號 listingValidation)', () => {
  it('passes a minimal valid listing with explicit no-defects', () => {
    expect(validateForPublish(base)).toEqual({});
  });
  it('maps 5 號 field paths onto form keys', () => {
    const e = validateForPublish({ ...base, title: ' ', edition: '', priceTwd: null, courseUses: [], noKnownDefects: false });
    expect(Object.keys(e).sort()).toEqual(['courseUses', 'defects', 'edition', 'price', 'title']);
    expect(formKeyOf('courseUses.2.semester')).toBe('course.2.semester');
    expect(formKeyOf('chapterConditions.0.photoUrls')).toBe('chapter.0.photos');
  });
  it('rejects print-year style academic year and edition mismatch', () => {
    const e = validateForPublish({ ...base, courseUses: [use({ academicYear: 2026, edition: '9th edition' })] });
    expect(e['course.0.academicYear']).toBeTruthy();
    expect(e['course.0.edition']).toBeTruthy();
  });
  it('complete disclosure needs every chapter 1..N; duplicates rejected', () => {
    const ch = (n: number) => ({ chapterNumber: n, chapterTitle: '', highlighting: 'none' as const, exercises: 'blank' as const, notes: 'none' as const, noteText: '', photoUrls: [] });
    const e = validateForPublish({ ...base, chapterDisclosure: 'complete', totalChapters: 3, chapterConditions: [ch(1), ch(1)] });
    expect(e['chapter.1.chapterNumber']).toBeTruthy();
    expect(e.chapters).toMatch(/2/);
  });
});
