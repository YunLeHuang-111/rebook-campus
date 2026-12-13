/**
 * Service composition — 4 號維護。依 docs/engineering/ARCHITECTURE.md「在 App 組合服務」。
 *
 * - catalog、chat：5 號正式服務（services/catalog.ts、chat.ts）。
 * - auth：6 號 services/auth.ts。有設定 Supabase（app/.env.local）→ 政大信箱驗證（services/nccuAuth.ts）；否則課堂模擬（services/mockAuth.ts）。
 *   示範身分兩種模式都可切換。
 * - billing：本機模擬付款服務（services/billing.ts）；沒有串接付款供應商。
 * catalog 與 billing 互相需要對方，用 late-binding 避免循環依賴。
 */
import type { Conversation, Listing, Message, Services } from '../contracts';
import { createCatalogService } from '../services/catalog';
import { createChatService } from '../services/chat';
import { createBillingService } from '../services/billing';
import { configureStubAuth, createAuthService, findUser, nccuNameOf, resetStubAuth, signOutStub, type NccuAuthService } from '../services/auth';
import { err, isVerified, ok } from '../contracts';
import { AUTH_MODE } from './authConfig';
import { getDemoPeople, getSeedConversations, getSeedListings, getSeedMessages } from './demoShelf';
import { setDisplayNameResolver } from '../ui/people';
import { createStorage, type ScopedStorage } from '../services/storage';
import { cloudNameOf, createCloudSync, wrapWithSync, type CloudDb } from './cloudSync';
import type { SupabaseClient } from '@supabase/supabase-js';

/** 政大信箱真實驗證的服務（AUTH_MODE === 'nccu' 時才有） */
let nccuAuth: NccuAuthService | null = null;
export function getNccuAuth(): NccuAuthService | null {
  return nccuAuth;
}

/** 身分驗證依環境設定切換；付款服務為本機 mock。 */
export const SERVICE_MODE: 'partial-stub' | 'live' = 'partial-stub';

/** 改示範資料內容時 +1 */
const SEED_VERSION = 'demo-ready-3'; // 3：Doris 回覆 Alex（示範未讀）
const SEED_VERSION_KEY = 'rebook.stub4.seedVersion';

/** 示範資料的 ID（各版本示範書、fixtures）；使用者自己建立的是 listing-／conv-／msg- 加亂數 */
const SEED_ID = /^(stub-|demo-|more-|listing-demo-|conv-demo-|msg-demo-|user-demo-)/;
const isSeedId = (id: string) => SEED_ID.test(id);

/**
 * 示範資料改版：只換掉示範的部分，保留使用者自己建立的資料（刊登的書、對話、訊息）。
 * 規則：新示範資料全部放入；舊資料中「不是示範 ID」的保留。
 * 使用者在示範對話裡送出的訊息，只要那段對話新版還在也保留。
 */
export function mergeSeed<T extends { id: string }>(current: T[] | null, seed: T[], keepAlso: (item: T) => boolean = () => false): T[] {
  const seedIds = new Set(seed.map((x) => x.id));
  const kept = (current ?? []).filter((x) => !seedIds.has(x.id) && (!isSeedId(x.id) || keepAlso(x)));
  return [...seed, ...kept];
}

function refreshSeeds(): void {
  const catalogStore: ScopedStorage = createStorage('catalog');
  const listings = catalogStore.read<Listing[]>('listings');
  if (listings.ok && listings.data) catalogStore.write('listings', mergeSeed(listings.data, getSeedListings()));

  const chatStore: ScopedStorage = createStorage('chat');
  const convos = chatStore.read<Conversation[]>('conversations');
  const msgs = chatStore.read<Message[]>('messages');
  if (convos.ok && convos.data) {
    const nextConvos = mergeSeed(convos.data, getSeedConversations());
    chatStore.write('conversations', nextConvos);
    if (msgs.ok && msgs.data) {
      const alive = new Set(nextConvos.map((c) => c.id));
      const merged = mergeSeed(msgs.data, getSeedMessages()).filter((m) => alive.has(m.conversationId));
      chatStore.write('messages', merged);
    }
  }
}

/** Supabase 資料表 → CloudDb（每張表最多讀 2000 筆） */
function supabaseDb(client: SupabaseClient): CloudDb {
  return {
    async select<T>(table: string) {
      const { data, error } = await client.from(table).select('*').limit(2000);
      if (error) { console.warn('[cloudSync]', table, error.message); return null; }
      return data as T[];
    },
    async upsert(table, rows, options) {
      const { error } = await client.from(table).upsert(rows, { onConflict: 'id', ignoreDuplicates: options?.ignoreDuplicates ?? false });
      if (error) { console.warn('[cloudSync]', table, error.message); return false; }
      return true;
    },
  };
}

type ResetFn = () => Promise<unknown>;
let resetters: ResetFn[] = [];

export function createServices(): Services {
  // 範例人物（Figma：Wayne／Princess／Doris／Alex），沿用 5 號使用者 ID
  configureStubAuth({ seedUsers: getDemoPeople });
  const { auth, nccu, client } = createAuthService();
  nccuAuth = nccu;
  // eslint-disable-next-line prefer-const
  let billing: Services['billing'];
  const catalog = createCatalogService(
    {
      getCurrentUser: auth.getCurrentUser,
      getPaidEntitlement: (draftId, orderId, revision) => billing.getPaidEntitlement(draftId, orderId, revision),
    },
    { seedListings: getSeedListings },
  );
  // QA-003：真實驗證模式下，未驗證身分不能存草稿（Supabase 帳號是新 ID，草稿會留在示範訪客身上）。
  // 頁面另有 RequireSignIn 給清楚畫面；這裡確保繞過頁面也一樣。
  if (AUTH_MODE === 'nccu') {
    const saveDraft = catalog.saveDraft;
    catalog.saveDraft = async (input, expectedRevision, expectedSellerId) => {
      const me = await auth.getCurrentUser();
      if (me.ok && (!me.data || !isVerified(me.data.verificationStatus))) {
        return err('UNVERIFIED', 'Sign in with your NCCU Google email before saving a draft, so it stays with your account.');
      }
      return saveDraft(input, expectedRevision, expectedSellerId);
    };
  }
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
        if (me && me.id === userId) return ok(me);
        const name = cloudNameOf(userId);
        return ok(name ? { id: userId, displayName: name, email: '', verificationStatus: 'nccuVerified' as const } : null);
      },
    },
    { seedConversations: getSeedConversations, seedMessages: getSeedMessages },
  );
  // 契約沒有名稱欄位：書卡／詳情的賣家名稱改查 auth（6 號合併後改用其查詢）
  setDisplayNameResolver((id) => findUser(id)?.displayName ?? nccuNameOf(id) ?? cloudNameOf(id));
  // 共用資料：登入政大帳號時，書／對話／訊息與 Supabase 同步（別人刊登的書、通知、聊天才看得到）
  if (client && nccu) {
    const cloud = createCloudSync({
      db: supabaseDb(client),
      me: async () => {
        const u = await nccu.getNccuUser();
        return u && isVerified(u.verificationStatus) ? { id: u.id, displayName: u.displayName } : null;
      },
      seedListings: getSeedListings,
      nameOf: (id) => findUser(id)?.displayName ?? nccuNameOf(id) ?? cloudNameOf(id) ?? '',
    });
    wrapWithSync(catalog, cloud.syncCatalog, ['search', 'getListing', 'getOwnListings'], ['saveDraft', 'setTradeStatus', 'submitForPayment', 'publishPaidDraft', 'updatePublishedListing', 'unlistListing', 'relistListing']);
    wrapWithSync(chat, cloud.syncChat, ['listConversations', 'listConversationSummaries', 'listMessages'], ['getOrCreateConversation', 'sendMessage']);
  }
  resetters = [catalog.resetDemoData, chat.resetDemoData, async () => resetStubAuth()];
  // 示範資料版本變了 → 換成新版示範書與示範對話一次；使用者自己刊登的書、對話與付款紀錄都保留
  try {
    if (localStorage.getItem(SEED_VERSION_KEY) !== SEED_VERSION) {
      refreshSeeds();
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

