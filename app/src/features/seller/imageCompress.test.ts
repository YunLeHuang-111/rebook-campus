import { describe, expect, it } from 'vitest';
import { dataUrlBytes, fitSize } from './imageCompress';
import { semesterMatches } from '../../contracts';

describe('image compression helpers', () => {
  it('shrinks the long side only, keeping the aspect ratio', () => {
    expect(fitSize(4032, 3024, 1600)).toEqual({ w: 1600, h: 1200 });
    expect(fitSize(3024, 4032, 1400)).toEqual({ w: 1050, h: 1400 });
    expect(fitSize(800, 600, 1600)).toEqual({ w: 800, h: 600 }); // 不放大
  });

  it('measures the decoded size of a data URL', () => {
    expect(dataUrlBytes('data:image/jpeg;base64,' + 'A'.repeat(400))).toBe(300);
  });
});

describe('full-year semester', () => {
  it('a full-year course matches 1st and 2nd semester searches, not summer', () => {
    expect(semesterMatches('fullYear', 'first')).toBe(true);
    expect(semesterMatches('fullYear', 'second')).toBe(true);
    expect(semesterMatches('first', 'fullYear')).toBe(true);
    expect(semesterMatches('fullYear', 'fullYear')).toBe(true);
    expect(semesterMatches('fullYear', 'summer')).toBe(false);
    expect(semesterMatches('summer', 'fullYear')).toBe(false);
    expect(semesterMatches('first', 'second')).toBe(false);
    expect(semesterMatches(null, 'first')).toBe(false);
  });
});
