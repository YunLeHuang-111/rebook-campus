/**
 * 示範資料入口（5 號維護）。全部虛構，不能宣稱為政大真實課程資料。
 *
 * catalog／chat 服務初始化時以 seedIfMissing 寫入，不覆寫使用者已改過的資料；
 * 「重設示範資料」時以 resetNamespace 清除後重新寫入。
 * 回傳深拷貝，避免呼叫端修改到常數。
 */
import type { Conversation, Listing, Message, User } from '../contracts';
import { demoConversations, demoMessages } from './chat';
import { demoListings } from './listings';
import { demoUsers } from './users';

export { FIXTURE_IDS } from './ids';

/** 資料版本；fixtures 結構有不相容改動時 +1，服務可據此提示重設 */
export const FIXTURE_VERSION = 1;

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function getDemoUsers(): User[] {
  return clone([...demoUsers]);
}

export function getDemoListings(): Listing[] {
  return clone([...demoListings]);
}

export function getDemoConversations(): Conversation[] {
  return clone([...demoConversations]);
}

export function getDemoMessages(): Message[] {
  return clone([...demoMessages]);
}
