import { expect, it } from 'vitest';
import { formatShortId } from './format';

it('shows long order ids as a short reference that fits on a phone line', () => {
  expect(formatShortId('order-920e94a5-b08b-4e3a-aa61-e7030c77fb56')).toBe('#920E94A5');
  expect(formatShortId('abc123')).toBe('#ABC123');
});
