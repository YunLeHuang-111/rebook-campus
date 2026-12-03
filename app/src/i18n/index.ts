/**
 * 介面語言（4 號，2026-12-03）：英文（en）與繁體中文（zh-Hant）。程式名稱「ReBook NCCU」不翻譯。
 *
 * 用法：
 * - 頁面文字：t('Sell a book')、t('Wrong code. {n} tries left.', { n })。英文原文就是 key，查不到就顯示原文。
 * - 服務回傳的訊息：tr(message)。英文訊息（驗證）在中文模式翻成中文；5／6 號服務的中文訊息在英文模式翻成英文；
 *   含數字的訊息用 {n} 範本比對。
 * - 共用元件（Button、TextField、SelectField、PageHeader、EmptyState、ErrorState、MockNotice、Chip、Badge…）
 *   收到字串時自己會 tr()，頁面只需要包自己的段落、標題等文字。
 * - 書名、老師、課程、科系名稱是資料，不翻譯。
 */
import { useSyncExternalStore } from 'react';
import { ZH } from './zh';
import { EN_FROM_ZH } from './enFromZh';

export type Lang = 'en' | 'zh-Hant';
export const LANGS: { value: Lang; label: string; short: string }[] = [
  { value: 'zh-Hant', label: '繁體中文', short: '中' },
  { value: 'en', label: 'English', short: 'EN' },
];

const KEY = 'rebook.lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'zh-Hant') return saved;
  } catch { /* storage unavailable */ }
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'en';
  return /^zh/i.test(nav) ? 'zh-Hant' : 'en';
}

let lang: Lang = initialLang();
const listeners = new Set<() => void>();
applyDocumentLang();

function applyDocumentLang() {
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'zh-Hant' ? 'zh-Hant' : 'en';
}

export function getLang(): Lang { return lang; }

export function setLang(next: Lang): void {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  applyDocumentLang();
  listeners.forEach((f) => f());
}

function subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }

/** 讓元件在切換語言時重新渲染 */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang);
}

type Vars = Record<string, string | number>;
const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);

/** 頁面文字：英文原文為 key */
export function t(key: string, vars?: Vars): string {
  const s = lang === 'zh-Hant' ? (ZH[key] ?? key) : key;
  return fill(s, vars);
}

/** 範本（含 {x}）→ 比對用的正規表示式；快取 */
type Template = { re: RegExp; names: string[]; out: string };
const templateCache = new Map<Record<string, string>, Template[]>();
function templatesOf(dict: Record<string, string>): Template[] {
  let list = templateCache.get(dict);
  if (!list) {
    list = Object.entries(dict).filter(([k]) => /\{\w+\}/.test(k)).map(([k, out]) => {
      const names: string[] = [];
      const pattern = k.split(/(\{\w+\})/).map((part) => {
        const m = /^\{(\w+)\}$/.exec(part);
        if (m) { names.push(m[1]); return '(.+?)'; }
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }).join('');
      return { re: new RegExp(`^${pattern}$`), names, out };
    });
    templateCache.set(dict, list);
  }
  return list;
}

function lookup(dict: Record<string, string>, s: string): string | null {
  if (s in dict) return dict[s];
  for (const tpl of templatesOf(dict)) {
    const m = tpl.re.exec(s);
    if (m) return fill(tpl.out, Object.fromEntries(tpl.names.map((n, i) => [n, m[i + 1]])));
  }
  return null;
}

/**
 * 翻譯一段「現成的」文字（服務訊息、共用元件收到的字串）。查不到就原樣回傳，所以重複套用也安全。
 * 「訊息 (CODE)」這種結尾帶錯誤碼的也能翻：只翻前半段。
 */
export function tr(s: string): string;
export function tr(s: string | undefined): string | undefined;
export function tr(s: string | undefined): string | undefined {
  if (!s) return s;
  const dict = lang === 'zh-Hant' ? ZH : EN_FROM_ZH;
  const hit = lookup(dict, s);
  if (hit !== null) return hit;
  const withCode = /^(.*) \(([A-Z_]+)\)$/.exec(s);
  if (withCode) {
    const inner = lookup(dict, withCode[1]);
    if (inner !== null) return `${inner} (${withCode[2]})`;
  }
  return s;
}

/** React 子節點若是純字串就翻譯（共用元件用） */
export function trNode<T>(node: T): T {
  return (typeof node === 'string' ? tr(node) : node) as T;
}

/** 日期／時間格式用的語系 */
export function locale(): string { return lang === 'zh-Hant' ? 'zh-TW' : 'en-US'; }

/** 固定標籤表 → 取值時依目前語言翻譯（getter），呼叫端照舊用 TABLE[key] */
export function tRecord<K extends string>(src: Record<K, string>): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const k of Object.keys(src) as K[]) Object.defineProperty(out, k, { get: () => t(src[k]), enumerable: true });
  return out;
}
