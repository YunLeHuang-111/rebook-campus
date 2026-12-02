/**
 * STUB adapters — 4 號暫代，讓 shell、買家頁與 4 號的設計原型（prototypes/）可在 5／6 服務合併前運作。
 * 替換位置：app/src/app/services.ts（只改那一個檔）。合併 5／6 服務後刪除本資料夾。
 *
 * 依 PARALLEL_CONTRACT 撰寫守門規則，但「不是」正式實作，也不防使用者自行改瀏覽器儲存：
 * - catalog：stub fixtures＋本機草稿；search 只回 published；publishPaidDraft 一律拒絕（等 6 號付款）。
 * - chat：本機對話／訊息；需 demoVerified；不能聯絡自己；sold 不開新對話；訊息 trim、1–2000 字。
 * - auth：getCurrentUser／selectDemoUser；驗證流程回錯誤「待 6 號」，不做假成功。
 * - billing：全部回錯誤「待 6 號」。
 * 資料存在 localStorage `rebook.stub4.state`（4 號自己的 key）。
 */
import type {
  AuthService, BillingService, CatalogService, ChatService, Conversation, DraftInput, Listing, Message, Result, Services,
  TradeStatus, User, VerificationChallenge,
} from '../contracts';
import { listingMatchesQuery } from '../features/buyer/matching';
import { STUB_LISTINGS, STUB_USERS } from './fixtures';

const CURRENT_USER_KEY = 'rebook.stub4.currentUserId';
const STATE_KEY = 'rebook.stub4.state';
const STATE_VERSION = 3;
const LATENCY_MS = 120;
const MAX_MESSAGE = 2000;

interface StubState {
  version: number;
  listings: Listing[];
  conversations: Conversation[];
  messages: Message[];
}

const ok = <T,>(data: T): Result<T> => ({ ok: true, data });
const fail = <T,>(code: string, message: string): Result<T> => ({ ok: false, error: { code, message } });
const delay = () => new Promise((r) => setTimeout(r, LATENCY_MS));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const now = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---------- Mock auth state（依 6 號任務書暫定值；正式由 6 號 services/auth.ts 取代） ----------
const AUTH_KEY = 'rebook.stub4.auth';
export const DEMO_CODE = '123456';
export const CODE_TTL_MS = 5 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface AuthState { users: User[]; challenges: VerificationChallenge[] }

function loadAuth(): AuthState {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (raw) {
      const a = JSON.parse(raw) as AuthState;
      if (Array.isArray(a.users) && Array.isArray(a.challenges)) return a;
    }
  } catch { /* reseed */ }
  return { users: clone(STUB_USERS), challenges: [] };
}

function saveAuth(a: AuthState): boolean {
  try { localStorage.setItem(AUTH_KEY, JSON.stringify(a)); return true; } catch { return false; }
}

/** All demo identities (fixtures + accounts created by the mock sign-in). */
export function listDemoUsers(): User[] {
  return loadAuth().users;
}

function nameOf(userId: string): string {
  return loadAuth().users.find((u) => u.id === userId)?.displayName ?? userId;
}

function seedState(): StubState {
  const t = (min: number) => new Date(Date.parse('2026-12-01T06:00:00.000Z') + min * 60000).toISOString();
  const conversations: Conversation[] = [
    { id: 'stub-conv-princess-doris', listingId: 'stub-econ-8-doris', buyerId: 'stub-user-princess', sellerId: 'stub-user-doris', createdAt: t(0), buyerDisplayName: 'Princess Chen', sellerDisplayName: 'Doris Huang' },
    { id: 'stub-conv-doris-alex', listingId: 'stub-econ-8-alex', buyerId: 'stub-user-doris', sellerId: 'stub-user-alex', createdAt: t(30), buyerDisplayName: 'Doris Huang', sellerDisplayName: 'Alex Chen' },
  ];
  const m = (conversationId: string, senderId: string, text: string, min: number): Message => ({ id: `stub-msg-${conversationId}-${min}`, conversationId, senderId, text, createdAt: t(min) });
  const messages: Message[] = [
    m('stub-conv-princess-doris', 'stub-user-princess', 'Hi! Is this book still available? Which chapters have notes?', 1),
    m('stub-conv-princess-doris', 'stub-user-doris', 'Yes! Highlights in ch. 3, answers in ch. 5 and notes in ch. 8. The rest is clean.', 4),
    m('stub-conv-princess-doris', 'stub-user-princess', 'Great. Can we meet at the library tomorrow?', 6),
    m('stub-conv-doris-alex', 'stub-user-doris', 'Is the 8th edition still available?', 31),
    m('stub-conv-doris-alex', 'stub-user-alex', 'It is reserved for someone right now, but I can tell you if it frees up.', 35),
  ];
  return { version: STATE_VERSION, listings: clone(STUB_LISTINGS), conversations, messages };
}

function loadState(): StubState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as StubState;
      if (s.version === STATE_VERSION && Array.isArray(s.listings)) return s;
    }
  } catch { /* corrupt or unavailable → reseed */ }
  return seedState();
}

/** Clear all stub data and identity (demo reset button). */
export function resetStubData(): void {
  try {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem('rebook.buyer.prefs');
  } catch { /* ignore */ }
}

const ALLOWED: Record<TradeStatus, TradeStatus[]> = { available: ['reserved', 'sold'], reserved: ['available', 'sold'], sold: [] };

export function createStubServices(): Services {
  const state = loadState();

  function save(): Result<true> {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); return ok(true); } catch {
      return fail('STORAGE_ERROR', 'Could not save to browser storage (it may be full or disabled).');
    }
  }

  function currentUser(): User | null {
    let id: string | null = null;
    try { id = localStorage.getItem(CURRENT_USER_KEY); } catch { /* storage unavailable */ }
    return loadAuth().users.find((u) => u.id === (id ?? 'stub-user-wayne')) ?? null;
  }

  function isMember(c: Conversation, userId: string | undefined): boolean {
    return c.buyerId === userId || c.sellerId === userId;
  }

  const catalog: CatalogService = {
    async search(query) {
      await delay();
      return ok(clone(state.listings.filter((l) => listingMatchesQuery(l, query))));
    },
    async getListing(id) {
      await delay();
      const l = state.listings.find((x) => x.id === id);
      if (!l) return fail('NOT_FOUND', 'This listing does not exist or was removed.');
      if (l.publicationStatus !== 'published' && l.sellerId !== currentUser()?.id) return fail('NOT_FOUND', 'This listing is not published.');
      return ok(clone(l));
    },
    async saveDraft(input: DraftInput, expectedRevision?: number) {
      await delay();
      const me = currentUser();
      if (!me) return fail('FORBIDDEN', 'Choose a demo identity first.');
      if ((input.title ?? '').length > 200 || (input.description ?? '').length > 2000) return fail('VALIDATION_ERROR', 'Title or description is too long.');
      const t = now();
      if (input.id) {
        const l = state.listings.find((x) => x.id === input.id);
        if (!l) return fail('NOT_FOUND', 'Draft not found.');
        if (l.sellerId !== me.id) return fail('FORBIDDEN', 'You can only edit your own drafts.');
        if (l.publicationStatus === 'published') return fail('CONFLICT', 'Published listings cannot be edited in this MVP.');
        if (expectedRevision !== undefined && expectedRevision !== l.revision) {
          return fail('CONFLICT', `This draft changed elsewhere (now revision ${l.revision}). Reload before saving.`);
        }
        const { id: _ignored, ...rest } = input;
        void _ignored;
        Object.assign(l, rest, { revision: l.revision + 1, updatedAt: t });
        const s = save();
        return s.ok ? ok(clone(l)) : fail(s.error.code, s.error.message);
      }
      const { id: _ignored, ...rest } = input;
      void _ignored;
      const l: Listing = {
        id: uid('draft'), sellerId: me.id, sellerDisplayName: me.displayName,
        title: '', author: '', edition: '', priceTwd: 0, description: '', coverUrl: '', courseUses: [], chapterConditions: [],
        chapterDisclosure: 'unknown', totalChapters: null, defects: [],
        ...rest,
        tradeStatus: 'available', publicationStatus: 'draft', revision: 1, createdAt: t, updatedAt: t,
      };
      state.listings.push(l);
      const s = save();
      return s.ok ? ok(clone(l)) : fail(s.error.code, s.error.message);
    },
    async getOwnListings() {
      await delay();
      const me = currentUser();
      return ok(clone(state.listings.filter((l) => l.sellerId === me?.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))));
    },
    async setTradeStatus(id, status) {
      await delay();
      const me = currentUser();
      const l = state.listings.find((x) => x.id === id);
      if (!l) return fail('NOT_FOUND', 'Listing not found.');
      if (l.sellerId !== me?.id) return fail('FORBIDDEN', 'Only the seller can change trade status.');
      if (l.publicationStatus !== 'published') return fail('CONFLICT', 'Only published listings have a trade status.');
      if (l.tradeStatus === status) return ok(clone(l));
      if (!ALLOWED[l.tradeStatus].includes(status)) return fail('CONFLICT', l.tradeStatus === 'sold' ? 'Sold is final in this MVP.' : 'This status change is not allowed.');
      l.tradeStatus = status;
      l.updatedAt = now();
      const s = save();
      return s.ok ? ok(clone(l)) : fail(s.error.code, s.error.message);
    },
    async publishPaidDraft() {
      await delay();
      return fail('PAYMENT_REQUIRED', 'Stub: publishing needs role 6 listing-fee payment and role 5 publishPaidDraft.');
    },
  };

  const chat: ChatService = {
    async getOrCreateConversation(listingId) {
      await delay();
      const me = currentUser();
      if (!me || me.verificationStatus !== 'demoVerified') return fail('UNVERIFIED', 'Complete demo verification before contacting sellers.');
      const l = state.listings.find((x) => x.id === listingId && x.publicationStatus === 'published');
      if (!l) return fail('NOT_FOUND', 'Listing not found.');
      if (l.sellerId === me.id) return fail('FORBIDDEN', 'You cannot start a chat about your own listing.');
      const existing = state.conversations.find((c) => c.listingId === listingId && c.buyerId === me.id && c.sellerId === l.sellerId);
      if (existing) return ok(clone(existing));
      if (l.tradeStatus === 'sold') return fail('CONFLICT', 'This book is sold. New chats are closed.');
      const c: Conversation = {
        id: uid('conv'), listingId, buyerId: me.id, sellerId: l.sellerId, createdAt: now(),
        buyerDisplayName: me.displayName, sellerDisplayName: l.sellerDisplayName ?? nameOf(l.sellerId),
      };
      state.conversations.push(c);
      const s = save();
      return s.ok ? ok(clone(c)) : fail(s.error.code, s.error.message);
    },
    async listConversations() {
      await delay();
      const me = currentUser();
      return ok(clone(state.conversations.filter((c) => isMember(c, me?.id))));
    },
    async listMessages(conversationId) {
      await delay();
      const me = currentUser();
      const c = state.conversations.find((x) => x.id === conversationId);
      if (!c || !isMember(c, me?.id)) return fail('NOT_FOUND', 'Conversation not found.');
      return ok(clone(state.messages.filter((m) => m.conversationId === conversationId).sort((a, b) => a.createdAt.localeCompare(b.createdAt))));
    },
    async sendMessage(conversationId, text) {
      await delay();
      const me = currentUser();
      if (!me || me.verificationStatus !== 'demoVerified') return fail('UNVERIFIED', 'Complete demo verification before sending messages.');
      const c = state.conversations.find((x) => x.id === conversationId);
      if (!c || !isMember(c, me.id)) return fail('NOT_FOUND', 'Conversation not found.');
      const body = text.trim();
      if (!body) return fail('VALIDATION_ERROR', 'Message cannot be empty.');
      if (body.length > MAX_MESSAGE) return fail('VALIDATION_ERROR', `Message is too long (max ${MAX_MESSAGE} characters).`);
      const msg: Message = { id: uid('msg'), conversationId, senderId: me.id, text: body, createdAt: now() };
      state.messages.push(msg);
      const s = save();
      if (!s.ok) { state.messages.pop(); return fail(s.error.code, s.error.message); }
      return ok(clone(msg));
    },
  };

  function setCurrent(id: string): boolean {
    try { localStorage.setItem(CURRENT_USER_KEY, id); return true; } catch { return false; }
  }

  function issueChallenge(a: AuthState, user: User): VerificationChallenge {
    const t = Date.now();
    // 新 challenge 使同一使用者的舊 challenge 失效
    for (const c of a.challenges) if (c.userId === user.id && c.status === 'pending') c.status = 'expired';
    const ch: VerificationChallenge = {
      id: uid('chal'), userId: user.id, email: user.email,
      expiresAt: new Date(t + CODE_TTL_MS).toISOString(), resendAfter: new Date(t + RESEND_COOLDOWN_MS).toISOString(),
      attemptsRemaining: MAX_ATTEMPTS, status: 'pending',
    };
    a.challenges.push(ch);
    return ch;
  }

  const auth: AuthService = {
    async getCurrentUser() { await delay(); return ok(clone(currentUser())); },
    async selectDemoUser(userId) {
      await delay();
      const u = loadAuth().users.find((x) => x.id === userId);
      if (!u) return fail('NOT_FOUND', 'Unknown demo user.');
      if (!setCurrent(u.id)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(u));
    },
    /** Mock sign-in: the email picks an existing demo identity or creates one; never sends a real email. */
    async beginVerification(email) {
      await delay();
      const e = email.trim().toLowerCase();
      if (!EMAIL_RE.test(e) || e.length > 254) return fail('VALIDATION_ERROR', 'Enter a valid email address.');
      const a = loadAuth();
      let user = a.users.find((u) => u.email.toLowerCase() === e);
      if (!user) {
        const local = e.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'New student';
        user = { id: uid('user'), displayName: local.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40), email: e, verificationStatus: 'unverified' };
        a.users.push(user);
      }
      const ch = issueChallenge(a, user);
      if (!saveAuth(a) || !setCurrent(user.id)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(ch));
    },
    async verifyCode(challengeId, code) {
      await delay();
      const a = loadAuth();
      const ch = a.challenges.find((c) => c.id === challengeId);
      if (!ch) return fail('NOT_FOUND', 'This code request was not found. Send a new code.');
      if (ch.status === 'completed') return fail('CONFLICT', 'This code was already used.');
      if (ch.status === 'expired' || Date.parse(ch.expiresAt) <= Date.now()) {
        ch.status = 'expired'; saveAuth(a);
        return fail('CODE_EXPIRED', 'This code has expired. Send a new code.');
      }
      if (ch.attemptsRemaining <= 0) return fail('CODE_INVALID', 'Too many wrong codes. Send a new code.');
      if (!/^\d{6}$/.test(code.trim()) || code.trim() !== DEMO_CODE) {
        ch.attemptsRemaining -= 1;
        if (ch.attemptsRemaining <= 0) ch.status = 'expired';
        saveAuth(a);
        return fail('CODE_INVALID', ch.attemptsRemaining > 0 ? `Wrong code. ${ch.attemptsRemaining} tries left.` : 'Too many wrong codes. Send a new code.');
      }
      ch.status = 'completed';
      const user = a.users.find((u) => u.id === ch.userId);
      if (!user) return fail('NOT_FOUND', 'Account not found.');
      user.verificationStatus = 'demoVerified';
      if (!saveAuth(a) || !setCurrent(user.id)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(user));
    },
    async resendCode(challengeId) {
      await delay();
      const a = loadAuth();
      const ch = a.challenges.find((c) => c.id === challengeId);
      if (!ch) return fail('NOT_FOUND', 'This code request was not found.');
      if (ch.status === 'completed') return fail('CONFLICT', 'You are already verified.');
      const wait = Date.parse(ch.resendAfter) - Date.now();
      if (wait > 0) return fail('RESEND_TOO_SOON', `You can resend in ${Math.ceil(wait / 1000)} s.`);
      const user = a.users.find((u) => u.id === ch.userId);
      if (!user) return fail('NOT_FOUND', 'Account not found.');
      const next = issueChallenge(a, user);
      if (!saveAuth(a)) return fail('STORAGE_ERROR', 'Browser storage is unavailable.');
      return ok(clone(next));
    },
  };

  const notYet = <T,>() => fail<T>('PAYMENT_REQUIRED', 'Stub: listing fee & mock payment are implemented by role 6.');
  const billing: BillingService = {
    async quoteListingFee() { await delay(); return notYet(); },
    async createOrder() { await delay(); return notYet(); },
    async getOrder() { await delay(); return notYet(); },
    async simulatePayment() { await delay(); return notYet(); },
    async listOwnOrders() { await delay(); return ok([]); },
    async getPaidEntitlement() { await delay(); return ok({ paid: false }); },
  };

  return { catalog, chat, auth, billing };
}

/** Demo identities exposed for the shell's demo-identity switcher (stub only; 6 replaces with its own list). */
export const STUB_DEMO_USERS = STUB_USERS;

