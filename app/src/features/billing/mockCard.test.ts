import { describe, expect, it } from 'vitest';
import { EMPTY_CARD, formatCardNumber, formatExpiry, testCardOutcome, validateCard } from './mockCard';

const now = new Date('2026-12-03T00:00:00Z');
const good = { ...EMPTY_CARD, name: 'Doris Huang', number: '4242 4242 4242 4242', expiry: '12/28', cvc: '123', address: 'No. 64, Sec. 2, Zhinan Rd.', city: 'Taipei', postalCode: '116' };

describe('mock card form', () => {
  it('formats card number and expiry while typing', () => {
    expect(formatCardNumber('4242424242424242999')).toBe('4242 4242 4242 4242');
    expect(formatExpiry('1228')).toBe('12/28');
    expect(formatExpiry('1')).toBe('1');
  });

  it('only accepts the published test cards', () => {
    expect(testCardOutcome('4242 4242 4242 4242')).toBe('success');
    expect(testCardOutcome('4000000000000002')).toBe('failure');
    expect(testCardOutcome('5555 5555 5555 4444')).toBeNull();
    expect(validateCard({ ...good, number: '5555 5555 5555 4444' }, now).number).toMatch(/test card/);
  });

  it('validates every field, including expiry and billing address', () => {
    expect(validateCard(good, now)).toEqual({});
    const e = validateCard({ ...EMPTY_CARD, expiry: '13/30', cvc: '12', postalCode: 'abc' }, now);
    expect(Object.keys(e).sort()).toEqual(['address', 'city', 'cvc', 'expiry', 'name', 'number', 'postalCode']);
    expect(validateCard({ ...good, expiry: '11/26' }, now).expiry).toMatch(/expired/);
    expect(validateCard({ ...good, expiry: '12/26' }, now).expiry).toBeUndefined();
  });
});
