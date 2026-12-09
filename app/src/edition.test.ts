import { describe, expect, it } from 'vitest';
import { formatEdition, isNumericEdition } from './edition';

describe('edition formatting', () => {
  it('accepts only ASCII digits as stored edition input', () => {
    expect(isNumericEdition('8')).toBe(true);
    expect(isNumericEdition('\u7b2c8\u7248')).toBe(false);
    expect(isNumericEdition('\uff18')).toBe(false);
  });

  it('shows numeric editions with spaces', () => {
    expect(formatEdition('8')).toBe('\u7b2c 8 \u7248');
    expect(formatEdition('14')).toBe('\u7b2c 14 \u7248');
    expect(formatEdition('108')).toBe('\u7b2c 108 \u7248');
  });
});
