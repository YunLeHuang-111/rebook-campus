/**
 * Service composition — 4 號維護。依 docs/engineering/ARCHITECTURE.md「在 App 組合服務」。
 *
 * - catalog、chat：5 號正式服務（services/catalog.ts、chat.ts）。
 * - auth、billing：6 號尚未合併，暫用 4 號 stubs/authBilling.ts。
 *   6 號合併後只改本檔：改 import createAuthService／createBillingService，並把 billing 的 getDraft／publishPaidDraft 接上。
 * catalog 與 billing 互相需要對方，用 late-binding 避免循環依賴。
 */
import type { Services } from '../contracts';
import { createCatalogService } from '../services/catalog';
import { createChatService } from '../services/chat';
import { createStubAuthService, createStubBillingService, findUser, resetStubAuth } from '../stubs/authBilling';
import { ok } from '../contracts';
import { getSeedListings } from './demoShelf';
import { setDisplayNameResolver } from '../ui/people';

/** auth／billing 仍是 4 號暫代 */
export const SERVICE_MODE: 'partial-stub' | 'live' = 'partial-stub';

type ResetFn = () => Promise<unknown>;
let resetters: ResetFn[] = [];

export function createServices(): Services {
  const auth = createStubAuthService();
  // eslint-disable-next-line prefer-const
  let billing: Services['billing'];
  const catalog = createCatalogService(
    {
      getCurrentUser: auth.getCurrentUser,
      getPaidEntitlement: (draftId, orderId, revision) => billing.getPaidEntitlement(draftId, orderId, revision),
    },
    { seedListings: getSeedListings },
  );
  billing = createStubBillingService();
  const chat = createChatService({
    getCurrentUser: auth.getCurrentUser,
    getListing: catalog.getListing,
    getUser: async (userId) => ok(findUser(userId)),
  });
  // 契約沒有名稱欄位：書卡／詳情的賣家名稱改查 auth（6 號合併後改用其查詢）
  setDisplayNameResolver((id) => findUser(id)?.displayName);
  resetters = [catalog.resetDemoData, chat.resetDemoData, async () => resetStubAuth()];
  return { catalog, chat, auth, billing };
}

/** 全站「重設示範資料」：分別呼叫各服務的 resetDemoData（6 號合併後加入 auth／billing 的） */
export async function resetAllDemoData(): Promise<void> {
  for (const r of resetters) await r();
}

