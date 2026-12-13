import { describe, expect, it } from 'vitest';
import { getSeedListings } from '../../app/demoShelf';

const STUB_LISTINGS = getSeedListings();
import { buildChapterRows, conditionSummary, hasMarkings } from './condition';

const get = (id: string) => STUB_LISTINGS.find((l) => l.id === id)!;

describe('chapter condition rows (T11)', () => {
  it('complete listing exposes ch3 highlighting, ch5 answered, ch8 notes', () => {
    const rows = buildChapterRows(get('stub-econ-8-doris'));
    expect(rows).toHaveLength(10);
    const at = (n: number) => {
      const r = rows.find((x) => x.chapterNumber === n);
      if (r?.kind !== 'known') throw new Error(`chapter ${n} should be known`);
      return r.condition;
    };
    expect(at(3).highlighting).toBe('some');
    expect(at(5).exercises).toBe('completed');
    expect(at(8).notes).toBe('heavy');
  });

  it('partial listing fills missing chapters as unknown, never as clean', () => {
    const rows = buildChapterRows(get('stub-econ-8-alex'));
    expect(rows).toHaveLength(10);
    expect(rows.find((r) => r.chapterNumber === 3)?.kind).toBe('unknown');
    expect(rows.filter((r) => r.kind === 'unknown')).toHaveLength(7);
  });

  it('unknown disclosure has no rows and says not disclosed', () => {
    expect(buildChapterRows(get('stub-econ-8-trap'))).toEqual([]);
    expect(conditionSummary(get('stub-econ-8-trap'))).toMatch(/not disclosed/i);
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

  it('distinguishes uninspected dimensions from confirmed clean condition', () => {
    const uninspected = { chapterNumber: 1, chapterTitle: '', highlighting: null, exercises: null, notes: null, noteText: '', photoUrls: [] };
    const clean = { ...uninspected, highlighting: 'none' as const, exercises: 'blank' as const, notes: 'none' as const };
    expect(hasMarkings(uninspected)).toBe(false);
    expect(conditionSummary({ chapterDisclosure: 'complete', totalChapters: 1, chapterConditions: [uninspected] })).toContain('not fully checked');
    expect(conditionSummary({ chapterDisclosure: 'complete', totalChapters: 1, chapterConditions: [clean] })).toMatch(/0 of 1 chapters marked/i);
  });
});
