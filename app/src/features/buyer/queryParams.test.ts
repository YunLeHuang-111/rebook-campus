import { describe, expect, it } from 'vitest';
import { parseSearchQuery, searchQueryToString } from './queryParams';

describe('search query in URL', () => {
  it('round-trips all fields incl. Chinese teacher names', () => {
    const q = { keyword: 'econ', teacherName: '歐陽示範長名老師（虛構）', courseName: '經濟學', academicYear: 115, semester: 'second' as const, edition: '8th edition', minPrice: 100, maxPrice: 900, tradeStatus: 'reserved' as const };
    expect(parseSearchQuery(searchQueryToString(q))).toEqual(q);
  });
  it('drops invalid values instead of guessing', () => {
    expect(parseSearchQuery('?year=abc&semester=fall&status=green&min=-5&teacher=%20%20')).toEqual({});
  });
});
