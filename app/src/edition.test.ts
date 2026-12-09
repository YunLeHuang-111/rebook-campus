import { describe, expect, it } from 'vitest';
import { formatEdition, isNumericEdition } from './edition';

describe('edition formatting', () => {
  it('accepts only ASCII digits as stored edition input', () => {
    expect(isNumericEdition('8')).toBe(true);
    expect(isNumericEdition('第8版')).toBe(false);
    expect(isNumericEdition('８')).toBe(false);
  });

  it('shows numeric editions with Chinese numerals', () => {
    expect(formatEdition('8')).toBe('第八版');
    expect(formatEdition('14')).toBe('第十四版');
    expect(formatEdition('108')).toBe('第一百零八版');
  });
});
