/**
 * 顯示名稱查詢（4 號）。契約的 Listing／Conversation 沒有名稱欄位，只有 userId。
 * 預設查 5 號示範身分；App 組合服務時以 setDisplayNameResolver 換成 auth 的查詢（含假登入新建的身分）。
 */
import { getDemoUsers } from '../fixtures';

const FALLBACK = 'NCCU student';
const demoNames = new Map(getDemoUsers().map((u) => [u.id, u.displayName] as const));
let resolver: (userId: string) => string | null | undefined = (id) => demoNames.get(id);

export function setDisplayNameResolver(fn: (userId: string) => string | null | undefined): void {
  resolver = fn;
}

export function displayNameOf(userId: string): string {
  return resolver(userId) || FALLBACK;
}
