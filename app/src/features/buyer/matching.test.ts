import { describe, expect, it } from 'vitest';
import { DEMO_TEACHER_A as STUB_TEACHER_A, DEMO_TEACHER_B as STUB_TEACHER_B, getSeedListings } from '../../app/demoShelf';

const STUB_LISTINGS = getSeedListings();
import { findMatchingCourseUse, listingMatchesQuery } from './matching';

const ids = (q: Parameters<typeof listingMatchesQuery>[1]) => STUB_LISTINGS.filter((l) => listingMatchesQuery(l, q)).map((l) => l.id).sort();

describe('exact teacher-edition matching (T01/T02)', () => {
  it('teacher A + AY115 + first matches only listings whose SAME record matches', () => {
    expect(ids({ teacherName: STUB_TEACHER_A, academicYear: 115, semester: 'first' })).toEqual(['stub-econ-8-alex', 'stub-econ-8-doris']);
  });

  it('never stitches two records: trap listing has A@114-2 and B@115-1', () => {
    const trap = STUB_LISTINGS.find((l) => l.id === 'stub-econ-8-trap')!;
    expect(findMatchingCourseUse(trap, { teacherName: STUB_TEACHER_A, academicYear: 115, semester: 'first' })).toBeNull();
    expect(findMatchingCourseUse(trap, { teacherName: STUB_TEACHER_B, academicYear: 115, semester: 'first' })?.id).toBe('cu-5');
  });

  it('is trim + case-insensitive and AND-combines price and status', () => {
    expect(ids({ keyword: '  FOUNDATION ', tradeStatus: 'reserved' })).toEqual(['stub-econ-8-alex']);
    expect(ids({ keyword: 'foundation', maxPrice: 950 })).toEqual(['stub-econ-8-trap']);
  });

  it('edition must equal, not substring', () => {
    expect(ids({ teacherName: STUB_TEACHER_B, edition: '9th edition' })).toEqual(['stub-econ-9-alex']);
    expect(ids({ edition: '8th' })).toEqual([]);
  });

  it('never returns drafts or pendingPayment', () => {
    expect(ids({})).not.toContain('stub-draft-pending');
  });

  it('wrong edition for teacher gives no result (T02)', () => {
    expect(ids({ teacherName: STUB_TEACHER_A, edition: '9th edition' })).toEqual([]);
  });
});

describe('agrees with 5 號 catalog', () => {
  it('listingMatchesQuery equals 5 號 matchesQuery on every published demo listing', async () => {
    const { matchesQuery } = await import('../../services/catalog');
    const queries = [
      {}, { keyword: 'economics' }, { teacherName: STUB_TEACHER_A }, { teacherName: STUB_TEACHER_A, academicYear: 115, semester: 'first' as const },
      { courseName: '經濟學', semester: 'second' as const }, { edition: '8th edition' }, { minPrice: 500, maxPrice: 900 }, { tradeStatus: 'sold' as const },
    ];
    const published = STUB_LISTINGS.filter((l) => l.publicationStatus === 'published');
    for (const q of queries) {
      expect(published.filter((l) => listingMatchesQuery(l, q)).map((l) => l.id), JSON.stringify(q))
        .toEqual(published.filter((l) => matchesQuery(l, q)).map((l) => l.id));
    }
  });
});
