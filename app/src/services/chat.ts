/**
 * 聊天服務（5 號）
 *
 * 實作 contracts.ts 的 ChatService。資料存在 storage 的 chat namespace：
 * - conversations：Conversation[]
 * - messages：Message[]
 *
 * 同一瀏覽器切換示範身分即可演示買賣雙方；不是跨裝置即時通訊。
 * 身分一律由 deps.getCurrentUser 取得；本機示範不是正式安全權限。
 */

import {
  MESSAGE_MAX_LENGTH,
  err,
  ok,
  type ChatDeps,
  type ChatService,
  type Conversation,
  type Id,
  type Listing,
  type Message,
  type Result,
  type User,
} from '../contracts';
import { getDemoConversations, getDemoMessages, getDemoUsers } from '../fixtures';
import { charLength } from './listingValidation';
import { createStorage, type ScopedStorage } from './storage';

const KEY_CONVERSATIONS = 'conversations';
const KEY_MESSAGES = 'messages';

export interface ChatOptions {
  storage?: ScopedStorage;
  now?: () => Date;
  newId?: (prefix: string) => string;
  /** 4 號補充：首次寫入／重設時使用的示範對話與訊息；預設 fixtures（自檢沿用預設） */
  seedConversations?: () => Conversation[];
  seedMessages?: () => Message[];
}

/** 對話列表用的摘要 */
export interface ConversationSummary {
  conversation: Conversation;
  /** 目前使用者在這段對話的角色 */
  myRole: 'buyer' | 'seller';
  counterpartId: Id;
  counterpartName: string;
  /** 商品已不存在或不可讀時為 null */
  listing: Listing | null;
  lastMessage: Message | null;
  /** 最後訊息時間，沒有訊息時為對話建立時間；用於排序與顯示 */
  lastActivityAt: string;
}

export interface ChatServiceImpl extends ChatService {
  /** 對話列表：對方、商品、最後訊息；依最後活動時間新到舊 */
  listConversationSummaries(): Promise<Result<ConversationSummary[]>>;
  /** 清除 chat namespace 並重新寫入示範資料 */
  resetDemoData(): Promise<Result<void>>;
  readonly isPersistent: boolean;
}

function defaultNewId(prefix: string): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  const rand = c?.randomUUID ? c.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export function createChatService(deps: ChatDeps, options: ChatOptions = {}): ChatServiceImpl {
  const storage = options.storage ?? createStorage('chat');
  const now = () => (options.now ? options.now() : new Date()).toISOString();
  const newId = options.newId ?? defaultNewId;
  const fixtureNames = new Map(getDemoUsers().map((u) => [u.id, u.displayName] as const));

  function loadConversations(): Result<Conversation[]> {
    const r = storage.seedIfMissing<Conversation[]>(KEY_CONVERSATIONS, options.seedConversations ?? getDemoConversations);
    return r.ok ? ok(r.data.value) : r;
  }

  function loadMessages(): Result<Message[]> {
    const r = storage.seedIfMissing<Message[]>(KEY_MESSAGES, options.seedMessages ?? getDemoMessages);
    return r.ok ? ok(r.data.value) : r;
  }

  async function currentUser(): Promise<Result<User>> {
    const r = await deps.getCurrentUser();
    if (!r.ok) return r;
    if (!r.data) return err('UNVERIFIED', '請先選擇示範身分');
    return ok(r.data);
  }

  async function verifiedUser(): Promise<Result<User>> {
    const r = await currentUser();
    if (!r.ok) return r;
    if (r.data.verificationStatus !== 'demoVerified') return err('UNVERIFIED', '請先完成示範身分驗證才能傳訊息');
    return r;
  }

  const isParticipant = (c: Conversation, userId: Id) => c.buyerId === userId || c.sellerId === userId;

  /** 只有對話雙方可存取；其他人回 NOT_FOUND，不洩漏對話存在 */
  function findOwnConversation(list: Conversation[], id: Id, user: User): Result<Conversation> {
    const c = list.find((x) => x.id === id);
    if (!c || !isParticipant(c, user.id)) return err('NOT_FOUND', '找不到這段對話');
    return ok(c);
  }

  async function counterpartName(userId: Id): Promise<string> {
    if (deps.getUser) {
      const r = await deps.getUser(userId);
      if (r.ok && r.data) return r.data.displayName;
    }
    return fixtureNames.get(userId) ?? '使用者';
  }

  const sortMessages = (list: Message[]) =>
    list
      .map((m, i) => ({ m, i }))
      .sort((a, b) => a.m.createdAt.localeCompare(b.m.createdAt) || a.i - b.i)
      .map((x) => x.m);

  const service: ChatServiceImpl = {
    get isPersistent() {
      return storage.isPersistent;
    },

    async getOrCreateConversation(listingId) {
      const user = await currentUser();
      if (!user.ok) return user;

      const listing = await deps.getListing(listingId);
      if (!listing.ok) return listing;
      const l = listing.data;
      if (l.sellerId === user.data.id) return err('FORBIDDEN', '這是你自己刊登的書，不能聯絡自己');
      if (l.publicationStatus !== 'published') return err('NOT_FOUND', '找不到這件商品');

      const convs = loadConversations();
      if (!convs.ok) return convs;
      const existing = convs.data.find((c) => c.listingId === l.id && c.buyerId === user.data.id && c.sellerId === l.sellerId);
      // 既有對話一律可回到（含已售出後的售後詢問）
      if (existing) return ok(existing);

      if (user.data.verificationStatus !== 'demoVerified') return err('UNVERIFIED', '請先完成示範身分驗證才能聯絡賣家');
      if (l.tradeStatus === 'sold') return err('CONFLICT', '這本書已售出，不能開新的對話');

      const conversation: Conversation = {
        id: newId('conv'),
        listingId: l.id,
        buyerId: user.data.id,
        sellerId: l.sellerId,
        createdAt: now(),
      };
      // 寫入前再讀一次，避免連點建立兩段重複對話
      const latest = loadConversations();
      if (!latest.ok) return latest;
      const dup = latest.data.find((c) => c.listingId === l.id && c.buyerId === user.data.id && c.sellerId === l.sellerId);
      if (dup) return ok(dup);
      const saved = storage.write(KEY_CONVERSATIONS, [...latest.data, conversation]);
      return saved.ok ? ok(conversation) : saved;
    },

    async listConversations() {
      const summaries = await service.listConversationSummaries();
      return summaries.ok ? ok(summaries.data.map((s) => s.conversation)) : summaries;
    },

    async listConversationSummaries() {
      const user = await currentUser();
      if (!user.ok) return user;
      const convs = loadConversations();
      if (!convs.ok) return convs;
      const msgs = loadMessages();
      if (!msgs.ok) return msgs;

      const mine = convs.data.filter((c) => isParticipant(c, user.data.id));
      const lastByConv = new Map<Id, Message>();
      for (const m of sortMessages(msgs.data)) lastByConv.set(m.conversationId, m);

      const summaries: ConversationSummary[] = [];
      for (const c of mine) {
        const myRole = c.buyerId === user.data.id ? 'buyer' : 'seller';
        const counterpartId = myRole === 'buyer' ? c.sellerId : c.buyerId;
        const listing = await deps.getListing(c.listingId);
        const lastMessage = lastByConv.get(c.id) ?? null;
        summaries.push({
          conversation: c,
          myRole,
          counterpartId,
          counterpartName: await counterpartName(counterpartId),
          listing: listing.ok ? listing.data : null,
          lastMessage,
          lastActivityAt: lastMessage ? lastMessage.createdAt : c.createdAt,
        });
      }
      summaries.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
      return ok(summaries);
    },

    async listMessages(conversationId) {
      const user = await currentUser();
      if (!user.ok) return user;
      const convs = loadConversations();
      if (!convs.ok) return convs;
      const conv = findOwnConversation(convs.data, conversationId, user.data);
      if (!conv.ok) return conv;
      const msgs = loadMessages();
      if (!msgs.ok) return msgs;
      return ok(sortMessages(msgs.data.filter((m) => m.conversationId === conversationId)));
    },

    async sendMessage(conversationId, text) {
      const user = await verifiedUser();
      if (!user.ok) return user;
      const convs = loadConversations();
      if (!convs.ok) return convs;
      const conv = findOwnConversation(convs.data, conversationId, user.data);
      if (!conv.ok) return conv;

      const trimmed = text.trim();
      if (!trimmed) return err('VALIDATION_ERROR', '訊息不能空白', [{ field: 'text', message: '訊息不能空白' }]);
      if (charLength(trimmed) > MESSAGE_MAX_LENGTH)
        return err('VALIDATION_ERROR', `訊息最多 ${MESSAGE_MAX_LENGTH} 字`, [{ field: 'text', message: `訊息最多 ${MESSAGE_MAX_LENGTH} 字` }]);

      const msgs = loadMessages();
      if (!msgs.ok) return msgs;
      const message: Message = {
        id: newId('msg'),
        conversationId,
        senderId: user.data.id,
        text: trimmed,
        createdAt: now(),
      };
      const saved = storage.write(KEY_MESSAGES, [...msgs.data, message]);
      return saved.ok ? ok(message) : saved;
    },

    async resetDemoData() {
      const cleared = storage.resetNamespace();
      if (!cleared.ok) return cleared;
      const c = loadConversations();
      if (!c.ok) return c;
      const m = loadMessages();
      return m.ok ? ok(undefined) : m;
    },
  };

  return service;
}
