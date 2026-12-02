import { describe, expect, it } from 'vitest';
import { matchRoute, safeReturnTo } from './routes';

describe('routes', () => {
  it('matches every contract route', () => {
    const cases: [string, string][] = [
      ['/', 'home'], ['/search', 'search'], ['/books/abc', 'bookDetail'], ['/condition-guide', 'conditionGuide'],
      ['/sell', 'sell'], ['/sell/d1/preview', 'sellPreview'], ['/sell/l1/success', 'sellSuccess'], ['/profile', 'profile'],
      ['/messages', 'inbox'], ['/messages/c1', 'chat'], ['/verify', 'verifyEmail'], ['/verify/code', 'verifyCode'],
      ['/verify/result', 'verifyResult'], ['/seller/fees', 'sellerFees'], ['/checkout/o1', 'checkout'],
      ['/payment/o1/result', 'paymentResult'], ['/billing', 'billing'],
    ];
    for (const [p, name] of cases) expect(matchRoute(p)?.def.name, p).toBe(name);
    expect(matchRoute('/books/a%20b')?.params.listingId).toBe('a b');
    expect(matchRoute('/nope')).toBeNull();
  });

  it('returnTo only allows known in-app routes', () => {
    expect(safeReturnTo('/books/stub-econ-8-doris')).toBe('/books/stub-econ-8-doris');
    expect(safeReturnTo('/sell/d1/preview')).toBe('/sell/d1/preview');
    for (const bad of ['https://evil.test', '//evil.test', '/\\evil', 'javascript:alert(1)', '/unknown', '/verify', '/verify/code', '', null, undefined]) {
      expect(safeReturnTo(bad as string), String(bad)).toBeUndefined();
    }
  });
});
