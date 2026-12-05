import { afterEach, describe, expect, it } from 'vitest';
import { setLang, tr } from './index';

afterEach(() => setLang('en'));

/** 5 號 catalog／chat 服務原始碼（含刊登欄位檢查） */
const SOURCES = import.meta.glob(['../services/catalog.ts', '../services/chat.ts', '../services/listingValidation.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** 取出 err(code, '訊息')、add(field, '訊息')、message: '訊息' 裡的中文訊息；${x} 換成數字 */
function serviceMessages(src: string): string[] {
  const out: string[] = [];
  const re = /(?:\berr\(\s*'[A-Z_]+',\s*|\badd\(\s*(?:'[^']*'|`[^`]*`|\w+),\s*|\bmessage:\s*)(['`])((?:(?!\1)[^\\\n]|\\.)*)\1/g;
  for (const m of src.matchAll(re)) {
    const msg = m[2];
    if (!/[一-龥]/.test(msg)) continue;
    if (msg.startsWith('${')) continue; // 「${label}最多 ${max} 字」由呼叫端組字，個別欄位範本另有涵蓋
    out.push(msg.replace(/\$\{[^}]+\}/g, '7'));
  }
  return out;
}

describe('catalog／chat service messages', () => {
  it('finds the messages it is meant to check', () => {
    const all = Object.values(SOURCES).flatMap(serviceMessages);
    expect(all.length).toBeGreaterThan(70);
    expect(all).toContain('訊息最多 7 字');
  });

  it('has an English translation for every Chinese service message (enFromZh.ts)', () => {
    setLang('en');
    const missing = Object.entries(SOURCES).flatMap(([file, src]) =>
      serviceMessages(src).filter((s) => tr(s) === s).map((s) => `${s}  (${file})`));
    expect(missing).toEqual([]);
  });

  it('translates the chat fallback name', () => {
    setLang('en');
    expect(tr('使用者')).toBe('User');
  });
});
