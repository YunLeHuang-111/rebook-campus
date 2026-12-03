/**
 * Service composition — 4 號維護。依 docs/engineering/ARCHITECTURE.md「在 App 組合服務」。
 *
 * - catalog、chat：5 號正式服務（services/catalog.ts、chat.ts）。
 * - auth：有設定 Supabase（app/.env.local）→ 政大信箱驗證（app/nccuAuth.ts）；否則課堂模擬（stubs/authBilling.ts）。
 *   示範身分兩種模式都可切換。
 * - billing：本機模擬付款服務（services/billing.ts）；沒有串接付款供應商。
 * catalog 與 billing 互相需要對方，用 late-binding 避免循環依賴。
 */
import type { Services } from '../contracts';
import { createCatalogService } from '../services/catalog';
import { createChatService } from '../services/chat';
import { createBillingService } from '../services/billing';
import { configureStubAuth, createStubAuthService, findUser, resetStubAuth, signOutStub } from '../stubs/authBilling';
import { ok } from '../contracts';
import { getDemoPeople, getSeedConversations, getSeedListings, getSeedMessages } from './demoShelf';
import { setDisplayNameResolver } from '../ui/people';
import { createClient } from '@supabase/supabase-js';
import { AUTH_MODE, SUPABASE_ANON_KEY, SUPABASE_URL } from './authConfig';
import { createNccuAuthService, nccuNameOf, type NccuAuthService } from './nccuAuth';

/** 政大信箱真實驗證的服務（AUTH_MODE === 'nccu' 時才有） */
let nccuAuth: NccuAuthService | null = null;
export function getNccuAuth(): NccuAuthService | null {
  return nccuAuth;
}

/** 身分驗證依環境設定切換；付款服務為本機 mock。 */
export const SERVICE_MODE: 'partial-stub' | 'live' = 'partial-stub';

/** 改示範資料內容時 +1 */
const SEED_VERSION = 'figma-examples-1';
const SEED_VERSION_KEY = 'rebook.stub4.seedVersion';

type ResetFn = () => Promise<unknown>;
let resetters: ResetFn[] = [];

export function createServices(): Services {
  // 範例人物（Figma：Wayne／Princess／Doris／Alex），沿用 5 號使用者 ID
  configureStubAuth({ seedUsers: getDemoPeople });
  const demoAuth = createStubAuthService();
  nccuAuth = AUTH_MODE === 'nccu'
    ? createNccuAuthService(createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, storageKey: 'rebook.nccu.session' } }).auth, demoAuth)
    : null;
  const auth = nccuAuth ?? demoAuth;
  // eslint-disable-next-line prefer-const
  let billing: Services['billing'];
  const catalog = createCatalogService(
    {
      getCurrentUser: auth.getCurrentUser,
      getPaidEntitlement: (draftId, orderId, revision) => billing.getPaidEntitlement(draftId, orderId, revision),
    },
    { seedListings: getSeedListings },
  );
  billing = createBillingService({
    getCurrentUser: auth.getCurrentUser,
    getDraft: catalog.getListing,
    publishPaidDraft: catalog.publishPaidDraft,
  });
  const chat = createChatService(
    {
      getCurrentUser: auth.getCurrentUser,
      getListing: catalog.getListing,
      getUser: async (userId) => {
        const demo = findUser(userId);
        if (demo) return ok(demo);
        const me = nccuAuth ? await nccuAuth.getNccuUser() : null;
        return ok(me && me.id === userId ? me : null);
      },
    },
    { seedConversations: getSeedConversations, seedMessages: getSeedMessages },
  );
  // 契約沒有名稱欄位：書卡／詳情的賣家名稱改查 auth（6 號合併後改用其查詢）
  setDisplayNameResolver((id) => findUser(id)?.displayName ?? nccuNameOf(id));
  resetters = [catalog.resetDemoData, chat.resetDemoData, async () => resetStubAuth()];
  // 示範資料版本變了（例如換回 Figma 範例）→ 自動重設一次，避免瀏覽器裡殘留舊版資料
  try {
    if (localStorage.getItem(SEED_VERSION_KEY) !== SEED_VERSION) {
      void catalog.resetDemoData();
      void chat.resetDemoData();
      localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
    }
  } catch { /* storage unavailable: services fall back to memory */ }
  return { catalog, chat, auth, billing };
}

/** 登出：政大帳號（Supabase session）與示範身分都登出；不刪任何資料 */
export async function signOutCurrentUser(): Promise<void> {
  if (nccuAuth) await nccuAuth.signOutNccu();
  signOutStub();
}

/** 全站「重設示範資料」：分別呼叫各服務的 resetDemoData（6 號合併後加入 auth／billing 的） */
export async function resetAllDemoData(): Promise<void> {
  for (const r of resetters) await r();
}

