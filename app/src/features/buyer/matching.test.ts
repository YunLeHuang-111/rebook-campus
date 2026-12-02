import { describe, expect, it } from 'vitest';
import type { SearchQuery } from '../../contracts';
import { FIXTURE_IDS } from '../../fixtures';
import { matchesQuery } from '../../services/catalog';
import { getSeedListings } from '../../app/demoShelf';
import { findMatchingCourseUse, listingMatchesQuery } from './matching';

const L = FIXTURE_IDS.listings;
const all = getSeedListings();
const ids = (q: Parameters<typeof listingMatchesQuery>[1]) => all.filter((l) => listingMatchesQuery(l, q)).map((l) => l.id).sort();

describe('exact teacher-edition matching (T01/T02) on 5 號 fixtures', () => {
  it('teacher + AY + semester matches only listings whose SAME record matches', () => {
    expect(ids({ teacherName: '王示範', academicYear: 114, semester: 'first' })).toEqual([L.accounting14SellerA, L.accounting14SellerB].sort());
  });

  it('never stitches two records: acc14-a has 王示範@114-1 and 陳範例@115-1', () => {
    const trap = all.find((l) => l.id === L.accounting14SellerA)!;
    expect(findMatchingCourseUse(trap, { teacherName: '王示範', academicYear: 115 })).toBeNull();
    expect(findMatchingCourseUse(trap, { teacherName: '陳範例', academicYear: 115, semester: 'first' })?.id).toBe('cu-acc14a-2');
  });

  it('is trim + case-insensitive and AND-combines status', () => {
    expect(ids({ keyword: '  會計學原理 ', tradeStatus: 'reserved' })).toEqual([L.accounting14SellerB]);
    expect(ids({ keyword: 'python', maxPrice: 450 })).toEqual(['demo-mis-py']);
  });

  it('edition must equal, not substring; wrong edition gives nothing (T02)', () => {
    expect(ids({ teacherName: '王示範', edition: '第13版' })).toEqual([L.accounting13SellerB]);
    expect(ids({ teacherName: '陳範例', edition: '第13版' })).toEqual([]);
    expect(ids({ edition: '14' })).toEqual([]);
  });

  it('never returns drafts or pendingPayment', () => {
    expect(ids({})).not.toContain(L.draftSellerA);
    expect(ids({})).not.toContain(L.pendingSellerB);
  });

  it('agrees with 5 號 catalog matchesQuery on every published listing', () => {
    const queries: SearchQuery[] = [
      {}, { keyword: '經濟' }, { teacherName: '王示範' }, { teacherName: '陳範例', academicYear: 115 }, { courseName: '會計學', semester: 'second' },
      { edition: '第14版' }, { minPrice: 500, maxPrice: 900 }, { tradeStatus: 'sold' }, { teacherName: '王示範', academicYear: 115, semester: 'first' },
    ];
    const published = all.filter((l) => l.publicationStatus === 'published');
    for (const q of queries) {
      expect(published.filter((l) => listingMatchesQuery(l, q)).map((l) => l.id), JSON.stringify(q))
        .toEqual(published.filter((l) => matchesQuery(l, q)).map((l) => l.id));
    }
  });
});
