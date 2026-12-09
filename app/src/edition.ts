/** A user-entered edition is stored as ASCII decimal digits only. */
export function isNumericEdition(value: string): boolean {
  return /^\d+$/.test(value.trim());
}

const CHINESE_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const CHINESE_UNITS = ['', '十', '百', '千'];

function chineseNumber(value: string): string {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0 || number >= 10000) return value;
  if (number === 0) return CHINESE_DIGITS[0];

  const digits = String(number).split('').map(Number);
  const out: string[] = [];
  let zeroPending = false;
  digits.forEach((digit, index) => {
    const position = digits.length - index - 1;
    if (digit === 0) {
      if (out.length) zeroPending = true;
      return;
    }
    if (zeroPending) out.push(CHINESE_DIGITS[0]);
    zeroPending = false;
    if (!(digit === 1 && position === 1 && digits.length === 2)) out.push(CHINESE_DIGITS[digit]);
    out.push(CHINESE_UNITS[position]);
  });
  return out.join('');
}

/** Format the stored edition number for readers using Chinese numerals. */
export function formatEdition(value: string): string {
  const edition = value.trim();
  return isNumericEdition(edition) ? `第${chineseNumber(edition)}版` : edition;
}
