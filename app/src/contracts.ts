/**
 * ⚠️ STUB — 本檔由 5 號擁有（docs/PARALLEL_CONTRACT.md「共用型別」）。
 *
 * 4 號為了讓 shell 與買家頁能先編譯，依平行契約 v2 逐欄抄寫型別；不新增契約外的必填欄位。
 * 5 號的 contracts PR 可「整檔取代」本檔；若欄位名稱不同，請在交接中列出，4 號同日改買家頁。
 * 契約外欄位（皆選填、向後相容，見 docs/ux/SCREEN_SPEC.md「待 5 確認」）：
 *   Listing.sellerDisplayName、CourseUse.department、SearchQuery.department／college、
 *   Conversation.buyerDisplayName／sellerDisplayName。
 */

// ---------- Result / errors ----------

export type ErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'UNVERIFIED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'PAYMENT_REQUIRED'
  | 'PAYMENT_FAILED'
  | 'CODE_INVALID'
  | 'CODE_EXPIRED'
  | 'RESEND_TOO_SOON'
  | 'STORAGE_ERROR';

export interface AppError {
  code: ErrorCode | (string & {});
  message: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };

// ---------- Domain ----------

export type VerificationStatus = 'unverified' | 'demoVerified';

export interface User {
  id: string;
  displayName: string;
  /** 虛構信箱 */
  email: string;
  verificationStatus: VerificationStatus;
}

export type Semester = 'first' | 'second' | 'summer';
export type CourseUseSource = 'sellerReported' | 'demo';

export interface CourseUse {
  id: string;
  teacherName: string;
  courseName: string;
  /** 民國學年度，例如 115；不是印刷年或購書年 */
  academicYear: number;
  semester: Semester;
  edition: string;
  sourceType: CourseUseSource;
  sourceNote: string;
  /** 契約外、選填：開課科系 id（reference/nccu.ts，例如 econ、mis）。未提供時顯示「Department not provided」。待 5 確認。 */
  department?: string;
}

export type HighlightingLevel = 'none' | 'some' | 'heavy';
export type ExercisesLevel = 'blank' | 'partial' | 'completed';
export type NotesLevel = 'none' | 'some' | 'heavy';

export interface ChapterCondition {
  chapterNumber: number;
  chapterTitle: string;
  highlighting: HighlightingLevel;
  exercises: ExercisesLevel;
  notes: NotesLevel;
  noteText: string;
  photoUrls: string[];
}

export type ChapterDisclosure = 'complete' | 'partial' | 'unknown';
export type TradeStatus = 'available' | 'reserved' | 'sold';
export type PublicationStatus = 'draft' | 'pendingPayment' | 'published';

export interface Listing {
  id: string;
  sellerId: string;
  /** 契約外、選填：顯示用賣家名稱。待 5 確認，缺時 UI 顯示 sellerId。 */
  sellerDisplayName?: string;
  title: string;
  author: string;
  edition: string;
  priceTwd: number;
  description: string;
  coverUrl: string;
  courseUses: CourseUse[];
  chapterConditions: ChapterCondition[];
  chapterDisclosure: ChapterDisclosure;
  totalChapters: number | null;
  defects: string[];
  tradeStatus: TradeStatus;
  publicationStatus: PublicationStatus;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationChallenge {
  id: string;
  userId: string;
  email: string;
  expiresAt: string;
  resendAfter: string;
  attemptsRemaining: number;
  status: 'pending' | 'expired' | 'completed';
}

export interface FeeQuote {
  draftId: string;
  revision: number;
  amountTwd: number;
  currency: 'TWD';
  pricingVersion: string;
}

export type FeeOrderStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled';

export interface FeeOrder {
  id: string;
  sellerId: string;
  draftId: string;
  revision: number;
  amountTwd: number;
  currency: 'TWD';
  pricingVersion: string;
  status: FeeOrderStatus;
  providerMode: 'mock';
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  createdAt: string;
  /** 契約外、選填：顯示用名稱（契約無依 id 取使用者的方法）。待 5 確認。 */
  buyerDisplayName?: string;
  sellerDisplayName?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

// ---------- Service ports ----------

export interface SearchQuery {
  keyword?: string;
  /** 契約外、選填：科系 id，需與其他課程條件命中同一筆 CourseUse */
  department?: string;
  /** 契約外、選填：學院 id；同一筆 CourseUse 的科系需屬於此學院 */
  college?: string;
  teacherName?: string;
  courseName?: string;
  academicYear?: number;
  semester?: Semester;
  edition?: string;
  minPrice?: number;
  maxPrice?: number;
  tradeStatus?: TradeStatus;
}

/** 草稿輸入；頁面不能直接寫 publicationStatus（5 號可再細化） */
export type DraftInput = Partial<
  Omit<Listing, 'id' | 'sellerId' | 'publicationStatus' | 'revision' | 'createdAt' | 'updatedAt' | 'tradeStatus'>
> & { id?: string };

export type PaymentOutcome = 'success' | 'failure' | 'cancel';

export interface CatalogService {
  search(query: SearchQuery): Promise<Result<Listing[]>>;
  getListing(id: string): Promise<Result<Listing>>;
  saveDraft(input: DraftInput, expectedRevision?: number): Promise<Result<Listing>>;
  getOwnListings(): Promise<Result<Listing[]>>;
  setTradeStatus(id: string, status: TradeStatus): Promise<Result<Listing>>;
  publishPaidDraft(draftId: string, orderId: string): Promise<Result<Listing>>;
}

export interface ChatService {
  getOrCreateConversation(listingId: string): Promise<Result<Conversation>>;
  listConversations(): Promise<Result<Conversation[]>>;
  listMessages(conversationId: string): Promise<Result<Message[]>>;
  sendMessage(conversationId: string, text: string): Promise<Result<Message>>;
}

export interface AuthService {
  getCurrentUser(): Promise<Result<User | null>>;
  selectDemoUser(userId: string): Promise<Result<User>>;
  beginVerification(email: string): Promise<Result<VerificationChallenge>>;
  verifyCode(challengeId: string, code: string): Promise<Result<User>>;
  resendCode(challengeId: string): Promise<Result<VerificationChallenge>>;
}

export interface BillingService {
  quoteListingFee(draftId: string): Promise<Result<FeeQuote>>;
  createOrder(draftId: string): Promise<Result<FeeOrder>>;
  getOrder(orderId: string): Promise<Result<FeeOrder>>;
  simulatePayment(orderId: string, outcome: PaymentOutcome): Promise<Result<FeeOrder>>;
  /** 契約表寫「→ FeeOrder」，語意為本人訂單列表；此處以陣列表示，待 6／5 確認 */
  listOwnOrders(): Promise<Result<FeeOrder[]>>;
  getPaidEntitlement(draftId: string, orderId: string, revision: number): Promise<Result<{ paid: boolean }>>;
}

export interface Services {
  catalog: CatalogService;
  chat: ChatService;
  auth: AuthService;
  billing: BillingService;
}

export interface PageDeps {
  services: Services;
  navigate: (path: string) => void;
}

// 各頁額外 props（契約：詳情 listingId，預覽 draftId，成功 listingId，聊天 conversationId，結帳／付款結果 orderId）
export interface BookDetailPageProps extends PageDeps { listingId: string }
export interface ListingPreviewPageProps extends PageDeps { draftId: string }
export interface ListingSuccessPageProps extends PageDeps { listingId: string }
export interface ChatPageProps extends PageDeps { conversationId: string }
export interface CheckoutPageProps extends PageDeps { orderId: string }
export interface PaymentResultPageProps extends PageDeps { orderId: string }
/** 驗證頁可收站內 returnTo（App 已過濾為已知路由）；亦可由 auth 服務保存 */
export interface VerifyPageProps extends PageDeps { returnTo?: string }
