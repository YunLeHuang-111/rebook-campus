import { afterEach, describe, expect, it } from 'vitest';
import { getLang, locale, setLang, t, tr, tRecord } from './index';
import { ZH } from './zh';
import { EN_FROM_ZH } from './enFromZh';

afterEach(() => setLang('en'));

/** 原始碼（Vite 在測試時讀成字串） */
const SOURCES = import.meta.glob(['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}', '!../i18n/**', '!../fixtures/**', '!../reference/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('i18n', () => {
  it('has a Chinese translation for every t() literal in the app', () => {
    const missing = new Set<string>();
    expect(Object.keys(SOURCES).length).toBeGreaterThan(40);
    for (const [file, src] of Object.entries(SOURCES)) {
      for (const m of src.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)+)'/g)) {
        const key = m[1].replace(/\\'/g, "'");
        if (!(key in ZH)) missing.add(`${key}  (${file})`);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('translates static labels passed directly to shared UI components', () => {
    const missing = new Set<string>();
    for (const [file, src] of Object.entries(SOURCES)) {
      for (const tag of src.matchAll(/<(?:Button|TextField|SelectField|PageHeader|MockNotice|EmptyState|ErrorState)\b[^>]*>/g)) {
        for (const [, key] of tag[0].matchAll(/\b(?:label|title|backLabel|actionLabel|description)="([^"]+)"/g)) {
          if (!(key in ZH)) missing.add(`${key}  (${file})`);
        }
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('keeps the app name untranslated', () => {
    expect(Object.values(ZH).some((v) => v.includes('ReBook NCCU') || /瑞|睿書/.test(v))).toBe(false);
    setLang('zh-Hant');
    expect(t('Publish this book to the ReBook catalog')).toContain('ReBook');
  });

  it('switches language, persists it and sets the document language', () => {
    expect(getLang()).toBe('en');
    expect(t('Sell a book')).toBe('Sell a book');
    setLang('zh-Hant');
    expect(t('Sell a book')).toBe('刊登二手書');
    expect(t('Resend in {n}s', { n: 30 })).toBe('30 秒後可重寄');
    expect(document.documentElement.lang).toBe('zh-Hant');
    expect(localStorage.getItem('rebook.lang')).toBe('zh-Hant');
    expect(locale()).toBe('zh-TW');
  });

  it('translates service messages, including numbers and error codes', () => {
    setLang('zh-Hant');
    expect(tr('Wrong code. 2 tries left.')).toBe('驗證碼錯誤，還可以再試 2 次。');
    expect(tr('Too many wrong codes. Send a new code. (CODE_INVALID)')).toBe('錯誤次數太多，請重新寄送驗證碼。 (CODE_INVALID)');
    setLang('en');
    expect(tr('草稿有 3 項格式錯誤')).toBe('The draft has 3 format errors');
    expect(tr('書名最多 120 字')).toBe('Title can be at most 120 characters');
    expect(tr('找不到這筆付款訂單 (NOT_FOUND)')).toBe('This payment order was not found (NOT_FOUND)');
    expect(tr('Some unknown text')).toBe('Some unknown text');
  });

  it('label tables follow the current language', () => {
    const labels = tRecord({ a: 'No notes' });
    expect(labels.a).toBe('No notes');
    setLang('zh-Hant');
    expect(labels.a).toBe('無筆記');
  });

  it('dictionaries have no empty values', () => {
    expect(Object.entries(ZH).filter(([, v]) => !v.trim())).toEqual([]);
    expect(Object.entries(EN_FROM_ZH).filter(([, v]) => !v.trim())).toEqual([]);
  });
});
