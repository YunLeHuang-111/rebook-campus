/**
 * Service composition — 4 號維護（App 注入 catalog／chat（5）＋ auth／billing（6））。
 *
 * ▶ 替換位置：5、6 的服務合併後，只改這個檔：
 *     import { createStorage } from '../services/storage';
 *     import { createCatalogService } from '../services/catalog';
 *     import { createChatService } from '../services/chat';
 *     import { createAuthService } from '../services/auth';
 *     import { createBillingService } from '../services/billing';
 *   並依契約組合 callbacks，避免循環依賴：
 *     catalog 需要 getCurrentUser、getPaidEntitlement（來自 auth／billing）
 *     billing 需要 getDraft、getCurrentUser（來自 catalog／auth）
 *   以 late-binding（先宣告變數、callback 內再呼叫）組合，App 不重寫付款或聊天邏輯。
 *   實際建構子名稱以 5／6 交接為準。
 */
import type { Services } from '../contracts';
import { createStubServices } from '../stubs/stubServices';

export const SERVICE_MODE: 'stub' | 'live' = 'stub';

export function createServices(): Services {
  return createStubServices();
}
