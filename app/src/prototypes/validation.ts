/**
 * 發布前驗證 — 4 號原型的表單轉接層。規則本身用 5 號的 services/listingValidation.ts（唯一來源），
 * 這裡只把 5 號的欄位路徑對應到原型表單的欄位 key，讓錯誤顯示在對應欄位旁。
 */
import type { Listing } from '../contracts';
import { collectPublishIssues } from '../services/listingValidation';

export type PublishErrors = Record<string, string>;

type Checkable = Parameters<typeof collectPublishIssues>[0];

/** 5 號欄位路徑 → 表單 key */
export function formKeyOf(field: string): string {
  if (field === 'priceTwd') return 'price';
  if (field === 'chapterConditions') return 'chapters';
  if (/^defects\.\d+$/.test(field)) return 'defects';
  let m = /^courseUses\.(\d+)\.(\w+)$/.exec(field);
  if (m) return `course.${m[1]}.${m[2]}`;
  m = /^chapterConditions\.(\d+)\.(\w+)$/.exec(field);
  if (m) return `chapter.${m[1]}.${m[2] === 'photoUrls' ? 'photos' : m[2]}`;
  return field;
}

export function validateForPublish(l: Checkable | Pick<Listing, keyof Checkable>): PublishErrors {
  const e: PublishErrors = {};
  for (const issue of collectPublishIssues(l)) {
    const key = formKeyOf(issue.field);
    if (!(key in e)) e[key] = issue.message;
  }
  return e;
}
