/**
 * 模擬刷卡表單的規則（4 號，2026-12-03 專案負責人決定加入卡號與帳單地址畫面）。
 *
 * 安全原則（課堂展示，不是真的收款）：
 * - 只接受下列「測試卡號」；其他號碼一律拒絕，提示改用測試卡，所以真卡號不會被「處理」。
 * - 卡號、到期日、安全碼、帳單地址只留在頁面記憶體，不存 localStorage、不送到任何服務；訂單只記結果。
 * - 欄位關閉瀏覽器自動填入，避免把使用者存在瀏覽器裡的真卡帶出來。
 */
import type { PaymentOutcome } from '../../contracts';

export const TEST_CARDS = [
  { number: '4242 4242 4242 4242', outcome: 'success' as PaymentOutcome, label: 'Payment succeeds' },
  { number: '4000 0000 0000 0002', outcome: 'failure' as PaymentOutcome, label: 'Card declined' },
] as const;

export interface CardForm {
  name: string;
  number: string;
  expiry: string; // MM/YY
  cvc: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export const EMPTY_CARD: CardForm = { name: '', number: '', expiry: '', cvc: '', address: '', city: '', postalCode: '', country: 'TW' };

export const COUNTRIES = [
  { value: 'TW', label: 'Taiwan' },
  { value: 'HK', label: 'Hong Kong' },
  { value: 'MO', label: 'Macau' },
  { value: 'JP', label: 'Japan' },
  { value: 'US', label: 'United States' },
  { value: 'OTHER', label: 'Other' },
];

export const digitsOf = (s: string) => s.replace(/\D/g, '');

/** 輸入時自動加空白：4242424242424242 → 4242 4242 4242 4242 */
export function formatCardNumber(input: string): string {
  return digitsOf(input).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** 輸入時自動加斜線：1228 → 12/28 */
export function formatExpiry(input: string): string {
  const d = digitsOf(input).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function testCardOutcome(number: string): PaymentOutcome | null {
  const d = digitsOf(number);
  return TEST_CARDS.find((c) => digitsOf(c.number) === d)?.outcome ?? null;
}

/** 欄位錯誤（英文原文；畫面用 t() 翻譯）。now 可注入方便測試 */
export function validateCard(f: CardForm, now = new Date()): Partial<Record<keyof CardForm, string>> {
  const e: Partial<Record<keyof CardForm, string>> = {};
  if (!f.name.trim()) e.name = 'Enter the name on the card.';
  const num = digitsOf(f.number);
  if (!num) e.number = 'Enter a card number.';
  else if (num.length !== 16) e.number = 'Card number must be 16 digits.';
  else if (!testCardOutcome(num)) e.number = 'This demo only accepts the test card numbers below. Never enter a real card.';
  const m = /^(\d{2})\/(\d{2})$/.exec(f.expiry);
  if (!m) e.expiry = 'Enter the expiry date as MM/YY.';
  else {
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    if (month < 1 || month > 12) e.expiry = 'Enter a month from 01 to 12.';
    else if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) e.expiry = 'This card has expired.';
  }
  if (!/^\d{3}$/.test(f.cvc)) e.cvc = 'Enter the 3-digit security code.';
  if (!f.address.trim()) e.address = 'Enter the billing address.';
  if (!f.city.trim()) e.city = 'Enter the city.';
  if (!/^\d{3,6}$/.test(f.postalCode.trim())) e.postalCode = 'Enter a 3–6 digit postal code.';
  if (!f.country) e.country = 'Choose a country or region.';
  return e;
}
