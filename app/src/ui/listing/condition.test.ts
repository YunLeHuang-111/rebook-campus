import { describe, expect, it } from 'vitest';
import { FIXTURE_IDS, getDemoListings } from '../../fixtures';
import { buildChapterRows, conditionSummary } from './condition';

const L = FIXTURE_IDS.listings;
const get = (id: string) => getDemoListings().find((l) => l.id === id)!;

describe('chapter condition rows (T11) on 5 號 fixtures', () => {
  it('complete listing exposes ch3 highlighting, ch5 answered, ch8 notes', () => {
    const rows = buildChapterRows(get(L.accounting14SellerA));
    expect(rows).toHaveLength(10);
    const at = (n: number) => {
      const r = rows.find((x) => x.chapterNumber === n);
      if (r?.kind !== 'known') throw new Error(`chapter ${n} should be known`);
      return r.condition;
    };
    expect(at(3).highlighting).toBe('heavy');
    expect(at(5).exercises).toBe('completed');
    expect(at(8).notes).toBe('heavy');
  });

  it('partial listing fills missing chapters as unknown, never as clean', () => {
    const rows = buildChapterRows(get(L.accounting14SellerB));
    expect(rows).toHaveLength(10);
    expect(rows.find((r) => r.chapterNumber === 4)?.kind).toBe('unknown');
    expect(rows.filter((r) => r.kind === 'unknown')).toHaveLength(7);
  });

  it('unknown disclosure has no rows and says not disclosed', () => {
    expect(buildChapterRows(get(L.accounting13SellerB))).toEqual([]);
    expect(conditionSummary(get(L.accounting13SellerB))).toMatch(/not disclosed/i);
  });

  it('keeps chapters beyond totalChapters and ignores duplicate numbers', () => {
    const rows = buildChapterRows({
      totalChapters: 2,
      chapterConditions: [
        { chapterNumber: 3, chapterTitle: 'x', highlighting: 'none', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [] },
        { chapterNumber: 1, chapterTitle: 'a', highlighting: 'some', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [] },
        { chapterNumber: 1, chapterTitle: 'dup', highlighting: 'heavy', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [] },
      ],
    });
    expect(rows.map((r) => [r.chapterNumber, r.kind])).toEqual([[1, 'known'], [2, 'unknown'], [3, 'known']]);
    expect(rows[0].kind === 'known' && rows[0].condition.chapterTitle).toBe('a');
  });
});
