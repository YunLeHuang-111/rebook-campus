/**
 * ReBook NCCU 共用資料契約（5 號維護）
 *
 * 來源：docs/PARALLEL_CONTRACT.md v2。欄位新增採向後相容；移除／改名需 4、5、6 三人確認。
 * 本檔只放型別、常數與純函式小工具，不含任何 I/O。
 * 與契約文字不同或補充之處以「契約補充」標註，請 4、6 核對。
 */

// ───────────────────────── 基本 ─────────────────────────

export type Id = string;
/** ISO-8601 時間字串，例如 2026-12-02T08:00:00.000Z */
export type IsoDateString = string;

// ───────────────────────── Result 與錯誤 ─────────────────────────

export const ERROR_CODES = [
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'UNVERIFIED',
  'FORBIDDEN',
  'CONFLICT',
  'PAYMENT_REQUIRED',
  'PAYMENT_FAILED',
  'CODE_INVALID',
  'CODE_EXPIRED',
  'RESEND_TOO_SOON',
  'STORAGE_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** 欄位層級的驗證問題，供表單把錯誤顯示在對應欄位。field 用點路徑，例如 courseUses.0.teacherName */
export interface FieldIssue {
  field: string;
  message: string;
}

export interface AppError {
  /** 至少包含 ERROR_CODES；保留 string 以便各服務新增細分碼 */
  code: ErrorCode | (string & {});
  message: string;
  /** 契約補充：VALIDATION_ERROR 時附上逐欄位問題 */
  fields?: FieldIssue[];
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function err<T = never>(code: AppError['code'], message: string, fields?: FieldIssue[]): Result<T> {
  return { ok: false, error: fields ? { code, message, fields } : { code, message } };
}

// ───────────────────────── 使用者 ─────────────────────────

/**
 * demoVerified：課堂模擬（示範碼），畫面文字為「示範驗證完成」。
 * 契約補充（4 號提議，待 5、6 確認）：nccuVerified＝已收到寄到政大 @g.nccu.edu.tw 信箱的驗證碼並驗證成功（Supabase 寄信），
 * 畫面文字「政大信箱驗證完成」。權限判斷一律用 isVerified()，不要寫死 'demoVerified'。
 */
export type VerificationStatus = 'unverified' | 'demoVerified' | 'nccuVerified';

/** 可聊天、送付款、發布的身分（示範驗證或政大信箱驗證） */
export function isVerified(status: VerificationStatus | null | undefined): boolean {
  return status === 'demoVerified' || status === 'nccuVerified';
}

export interface User {
  id: Id;
  displayName: string;
  /** 一律虛構 */
  email: string;
  verificationStatus: VerificationStatus;
}

// ───────────────────────── 老師用書 ─────────────────────────

/** first＝上學期、second＝下學期、fullYear＝整學年（上下學期都用）、summer＝暑修 */
export type Semester = 'first' | 'second' | 'fullYear' | 'summer';
export const SEMESTERS: readonly Semester[] = ['first', 'second', 'fullYear', 'summer'];
export const SEMESTER_LABELS: Record<Semester, string> = {
  first: '上學期',
  second: '下學期',
  fullYear: '整學年',
  summer: '暑修',
};

/** 搜尋學期是否符合：整學年的課同時算上、下學期；找整學年也會看到上或下學期的紀錄 */
export function semesterMatches(recorded: Semester | null, wanted: Semester): boolean {
  if (recorded === wanted) return true;
  const year = (s: Semester | null) => s === 'first' || s === 'second' || s === 'fullYear';
  return (recorded === 'fullYear' || wanted === 'fullYear') && year(recorded) && year(wanted);
}

/** sellerReported＝賣家填報；demo＝虛構示範資料。兩者都不是教師官方指定 */
export type CourseUseSource = 'sellerReported' | 'demo';
export const COURSE_USE_SOURCE_LABELS: Record<CourseUseSource, string> = {
  sellerReported: '賣家填報',
  demo: '示範資料',
};

export interface CourseUse {
  id: Id;
  teacherName: string;
  courseName: string;
  /**
   * 民國學年度（例如 115）；不是印刷年，也不是購書年。115 上下學期都存 115。
   * 契約補充：草稿未填時為 null；published 保證為整數。
   */
  academicYear: number | null;
  /** 契約補充：草稿未選時為 null；published 保證有值 */
  semester: Semester | null;
  /** 必須與所屬 Listing.edition 一致 */
  edition: string;
  sourceType: CourseUseSource;
  sourceNote: string;
  /**
   * 5 號於 2026-12-03 確認：選填，開課科系代碼（見 reference/nccu.ts 的 DEPARTMENTS id，例如 econ、mis）。
   * 用於依科系陳列與學院／科系篩選；未填代表科系未知，不影響精準搜尋規則。
   */
  department?: string;
}

// ───────────────────────── 書況 ─────────────────────────

export type HighlightingLevel = 'none' | 'some' | 'heavy';
export type ExercisesLevel = 'blank' | 'partial' | 'completed';
export type NotesLevel = 'none' | 'some' | 'heavy';

export const HIGHLIGHTING_LABELS: Record<HighlightingLevel, string> = {
  none: '無劃記',
  some: '少量劃記',
  heavy: '大量劃記',
};
export const EXERCISES_LABELS: Record<ExercisesLevel, string> = {
  blank: '習題空白',
  partial: '部分作答',
  completed: '已作答',
};
export const NOTES_LABELS: Record<NotesLevel, string> = {
  none: '無筆記',
  some: '少量筆記',
  heavy: '大量筆記',
};

export interface ChapterCondition {
  /** 正整數，同商品內不重複 */
  chapterNumber: number;
  chapterTitle: string;
  highlighting: HighlightingLevel | null;
  exercises: ExercisesLevel | null;
  notes: NotesLevel | null;
  noteText: string;
  photoUrls: string[];
}

/**
 * complete：totalChapters 必填且 1..totalChapters 每章都有資料
 * partial：至少 1 章；缺章顯示「未知」
 * unknown：可無章節；不得呈現為「無劃記」
 */
export type ChapterDisclosure = 'complete' | 'partial' | 'unknown';
export const CHAPTER_DISCLOSURE_LABELS: Record<ChapterDisclosure, string> = {
  complete: '逐章完整揭露',
  partial: '未完整揭露',
  unknown: '未完整揭露',
};

// ───────────────────────── 商品 ─────────────────────────

/** 交易燈號：綠 available、黃 reserved、紅 sold。不是書況評分 */
export type TradeStatus = 'available' | 'reserved' | 'sold';
export const TRADE_STATUS_LABELS: Record<TradeStatus, string> = {
  available: '可購買',
  reserved: '洽談／保留中',
  sold: '已售出',
};

/** 本次允許的交易狀態轉換；sold 為終態 */
export const TRADE_STATUS_TRANSITIONS: Record<TradeStatus, readonly TradeStatus[]> = {
  available: ['reserved', 'sold'],
  reserved: ['available', 'sold'],
  sold: [],
};

export function canTransitionTradeStatus(from: TradeStatus, to: TradeStatus): boolean {
  return TRADE_STATUS_TRANSITIONS[from].includes(to);
}

/** unlisted（4 號 2026-12-05）：賣家下架；搜尋不到、其他人打不開，可重新上架（不用再付費） */
export type PublicationStatus = 'draft' | 'pendingPayment' | 'published' | 'unlisted';

export interface Listing {
  id: Id;
  sellerId: Id;
  title: string;
  author: string;
  /** 這本實體書的版次 */
  edition: string;
  /** 書價（不是上架費）。契約補充：草稿未填時為 null；published 保證為正整數 */
  priceTwd: number | null;
  description: string;
  /** 契約補充：null 表示未上傳封面，UI 使用共用 placeholder */
  coverUrl: string | null;
  courseUses: CourseUse[];
  chapterConditions: ChapterCondition[];
  chapterDisclosure: ChapterDisclosure;
  totalChapters: number | null;
  defects: string[];
  /**
   * 契約補充：賣家明確勾選「無已知瑕疵」。
   * 發布時必須 noKnownDefects=true 且 defects 為空，或 noKnownDefects=false 且 defects 至少一項。
   * 用來區分「沒有瑕疵」與「沒填」。
   */
  noKnownDefects: boolean;
  tradeStatus: TradeStatus;
  publicationStatus: PublicationStatus;
  /** 每次草稿內容變更 +1；訂單綁定此值 */
  revision: number;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

// ───────────────────────── 驗證（6 號實作） ─────────────────────────

export type VerificationChallengeStatus = 'pending' | 'expired' | 'completed';

export interface VerificationChallenge {
  id: Id;
  userId: Id;
  email: string;
  expiresAt: IsoDateString;
  resendAfter: IsoDateString;
  attemptsRemaining: number;
  status: VerificationChallengeStatus;
}

// ───────────────────────── 上架費（6 號實作） ─────────────────────────

export interface FeeQuote {
  draftId: Id;
  revision: number;
  amountTwd: number;
  currency: 'TWD';
  pricingVersion: string;
}

export type FeeOrderStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled';
export type PaymentOutcome = 'success' | 'failure' | 'cancel';

export interface FeeOrder {
  id: Id;
  sellerId: Id;
  draftId: Id;
  revision: number;
  amountTwd: number;
  currency: 'TWD';
  pricingVersion: string;
  status: FeeOrderStatus;
  providerMode: 'mock';
  createdAt: IsoDateString;
}

export interface PaidEntitlement {
  paid: boolean;
}

// ───────────────────────── 聊天 ─────────────────────────

/** listingId＋buyerId＋sellerId 組合唯一 */
export interface Conversation {
  id: Id;
  listingId: Id;
  buyerId: Id;
  sellerId: Id;
  createdAt: IsoDateString;
}

export interface Message {
  id: Id;
  conversationId: Id;
  senderId: Id;
  /** trim 後非空，最多 MESSAGE_MAX_LENGTH 字 */
  text: string;
  createdAt: IsoDateString;
}

export const MESSAGE_MAX_LENGTH = 2000;

// ───────────────────────── 服務輸入 ─────────────────────────

export interface SearchQuery {
  /** 比對書名／作者／課名／老師，trim、不分大小寫 */
  keyword?: string;
  teacherName?: string;
  courseName?: string;
  academicYear?: number;
  semester?: Semester;
  edition?: string;
  minPrice?: number;
  maxPrice?: number;
  tradeStatus?: TradeStatus;
}

/** 表單送出的老師用書紀錄；id 留空代表新增，sourceType 由服務設為 sellerReported */
export interface CourseUseInput {
  id?: Id;
  teacherName: string;
  courseName: string;
  academicYear: number | null;
  semester: Semester | null;
  sourceNote: string;
  /** 選填，開課科系代碼；由服務 trim 並轉為小寫後保存。 */
  department?: string;
}

/**
 * 刊登草稿輸入。頁面不能直接寫 publicationStatus／tradeStatus／sellerId／revision。
 * CourseUse.edition 由服務統一帶入 Listing.edition，避免同商品宣稱兩個版次。
 * 草稿可不完整；進付款與發布前才跑完整驗證。
 */
export interface DraftInput {
  /** 省略＝建立新草稿 */
  id?: Id;
  title: string;
  author: string;
  edition: string;
  priceTwd: number | null;
  description: string;
  coverUrl: string | null;
  courseUses: CourseUseInput[];
  chapterConditions: ChapterCondition[];
  chapterDisclosure: ChapterDisclosure;
  totalChapters: number | null;
  defects: string[];
  noKnownDefects: boolean;
}

// ───────────────────────── 服務 ports（全部非同步） ─────────────────────────

/** 5 號實作 */
export interface CatalogService {
  /** 只回傳 published；老師／課程／學年／學期／版次必須同時符合同一筆 CourseUse */
  search(query: SearchQuery): Promise<Result<Listing[]>>;
  /** published 任何人可讀；draft／pendingPayment 只有賣家本人可讀，其他人得 NOT_FOUND */
  getListing(id: Id): Promise<Result<Listing>>;
  /** expectedRevision 與現存不符時回 CONFLICT */
  saveDraft(input: DraftInput, expectedRevision?: number, expectedSellerId?: Id): Promise<Result<Listing>>;
  getOwnListings(): Promise<Result<Listing[]>>;
  setTradeStatus(id: Id, status: TradeStatus): Promise<Result<Listing>>;
  /**
   * 契約補充：預覽頁確認後呼叫，跑完整發布驗證並將草稿轉為 pendingPayment（不改 revision），
   * 再導向 6 號的上架費頁。需本人且 demoVerified；expectedRevision 不符回 CONFLICT。
   * 之後若再 saveDraft，會回到 draft 並 revision+1，舊訂單不能發布新版本。
   */
  submitForPayment(draftId: Id, expectedRevision: number): Promise<Result<Listing>>;
  /**
   * 需本人、demoVerified、狀態 pendingPayment、資料通過驗證，且 billing 確認 draftId＋orderId＋revision 已付款。
   * 冪等：同一 draft＋order 已發布時再呼叫回傳既有結果；以其他 order 重複發布回 CONFLICT。
   */
  publishPaidDraft(draftId: Id, orderId: Id): Promise<Result<Listing>>;
  /**
   * 契約補充（4 號，2026-12-05）：選填。賣家修改已刊登（未售出）的書，不用重新刊登或再付上架費。
   * 書名、作者、版次不能改（回 VALIDATION_ERROR）；其他內容可改。
   * 需本人、已驗證；修改後內容要通過完整發布驗證；expectedRevision 不符回 CONFLICT；revision+1，維持發布與交易狀態。
   */
  updatePublishedListing?(id: Id, input: DraftInput, expectedRevision: number): Promise<Result<Listing>>;
  /** 契約補充（4 號，2026-12-05）：選填。賣家下架已發布的書（published → unlisted），內容與交易狀態保留 */
  unlistListing?(id: Id): Promise<Result<Listing>>;
  /** 重新上架（unlisted → published），內容不變、不用再付上架費；需已驗證 */
  relistListing?(id: Id): Promise<Result<Listing>>;
}

/** 5 號實作 */
export interface ChatService {
  getOrCreateConversation(listingId: Id): Promise<Result<Conversation>>;
  listConversations(): Promise<Result<Conversation[]>>;
  listMessages(conversationId: Id): Promise<Result<Message[]>>;
  sendMessage(conversationId: Id, text: string): Promise<Result<Message>>;
}

/** 6 號實作 */
export interface AuthService {
  getCurrentUser(): Promise<Result<User | null>>;
  selectDemoUser(userId: Id): Promise<Result<User>>;
  beginVerification(email: string): Promise<Result<VerificationChallenge>>;
  verifyCode(challengeId: Id, code: string): Promise<Result<User>>;
  resendCode(challengeId: Id): Promise<Result<VerificationChallenge>>;
  /**
   * 契約補充（4 號提議，待 6 號確認）：選填。註冊後在個人化頁填寫顯示名稱，
   * 避免以信箱帳號（學號）當名字。trim 後 1–40 字；需已登入。
   */
  updateDisplayName?(displayName: string): Promise<Result<User>>;
  /**
   * 契約補充（4 號，2026-12-04）：選填。第一次登入用信箱驗證碼，驗證後設定密碼；之後用信箱＋密碼登入。
   * 忘記密碼時再用驗證碼登入，驗證後 10 分鐘內可不輸入舊密碼直接設定新密碼。
   */
  signInWithPassword?(email: string, password: string): Promise<Result<User>>;
  /** 目前帳號是否設過密碼；currentRequired＝改密碼時要先輸入原密碼 */
  getPasswordStatus?(): Promise<Result<PasswordStatus>>;
  /** 設定或修改密碼；currentRequired 時必須給正確的 currentPassword */
  setPassword?(newPassword: string, currentPassword?: string): Promise<Result<User>>;
}

export interface PasswordStatus { hasPassword: boolean; currentRequired: boolean }

/** 6 號實作 */
export interface BillingService {
  quoteListingFee(draftId: Id): Promise<Result<FeeQuote>>;
  createOrder(draftId: Id): Promise<Result<FeeOrder>>;
  getOrder(orderId: Id): Promise<Result<FeeOrder>>;
  simulatePayment(orderId: Id, outcome: PaymentOutcome): Promise<Result<FeeOrder>>;
  /** 契約補充：契約表寫 FeeOrder，依語意應為陣列 */
  listOwnOrders(): Promise<Result<FeeOrder[]>>;
  getPaidEntitlement(draftId: Id, orderId: Id, revision: number): Promise<Result<PaidEntitlement>>;
}

export interface Services {
  catalog: CatalogService;
  chat: ChatService;
  auth: AuthService;
  billing: BillingService;
}

// ───────────────────────── 服務建構子 callbacks（避免循環依賴，於 App 組合） ─────────────────────────

export type GetCurrentUser = () => Promise<Result<User | null>>;

export interface CatalogDeps {
  getCurrentUser: GetCurrentUser;
  getPaidEntitlement: BillingService['getPaidEntitlement'];
}

export interface BillingDeps {
  getCurrentUser: GetCurrentUser;
  /** App 以 catalog.getListing 接上；只有本人可讀未發布草稿 */
  getDraft: (draftId: Id) => Promise<Result<Listing>>;
  /** 付款成功後由 billing 呼叫 */
  publishPaidDraft: CatalogService['publishPaidDraft'];
}

export interface ChatDeps {
  getCurrentUser: GetCurrentUser;
  getListing: CatalogService['getListing'];
  /**
   * 契約補充（選填）：查對方顯示名稱。auth 尚無此方法；未提供時 chat 以示範身分清單查名，查不到顯示「使用者」。
   */
  getUser?: (userId: Id) => Promise<Result<User | null>>;
}

// ───────────────────────── 頁面 props ─────────────────────────

export interface PageDeps {
  services: Services;
  navigate: (path: string) => void;
}

// 4 號
export type HomePageProps = PageDeps;
export type SearchPageProps = PageDeps;
export type BookDetailPageProps = PageDeps & { listingId: Id };
export type ConditionGuidePageProps = PageDeps;

// 5 號
export type ListingFormPageProps = PageDeps & { draftId?: Id };
export type ListingPreviewPageProps = PageDeps & { draftId: Id };
export type ListingSuccessPageProps = PageDeps & { listingId: Id };
export type ProfilePageProps = PageDeps;
export type InboxPageProps = PageDeps;
export type ChatPageProps = PageDeps & { conversationId: Id };

// 6 號（returnTo／email 可由 auth 服務保存，此處也允許 App 從 query 傳入）
export type VerifyEmailPageProps = PageDeps & { returnTo?: string };
export type VerifyCodePageProps = PageDeps & { returnTo?: string };
export type VerifyResultPageProps = PageDeps & { returnTo?: string };
export type SellerFeesPageProps = PageDeps & { draftId?: Id };
export type CheckoutPageProps = PageDeps & { orderId: Id };
export type PaymentResultPageProps = PageDeps & { orderId: Id };
export type BillingHistoryPageProps = PageDeps;

// ───────────────────────── 路徑 ─────────────────────────

/**
 * 站內路徑產生器，讓各 feature 用同一套拼法導覽。路由表本身由 4 號在 App 維護。
 * 契約補充：/sell/:draftId/edit（續編草稿）與 /seller/fees?draftId= 為 5 號提議，待 4、6 確認。
 */
export const paths = {
  home: () => '/',
  search: () => '/search',
  bookDetail: (listingId: Id) => `/books/${encodeURIComponent(listingId)}`,
  conditionGuide: () => '/condition-guide',

  sell: () => '/sell',
  editDraft: (draftId: Id) => `/sell/${encodeURIComponent(draftId)}/edit`,
  listingPreview: (draftId: Id) => `/sell/${encodeURIComponent(draftId)}/preview`,
  listingSuccess: (listingId: Id) => `/sell/${encodeURIComponent(listingId)}/success`,
  profile: () => '/profile',
  inbox: () => '/messages',
  chat: (conversationId: Id) => `/messages/${encodeURIComponent(conversationId)}`,

  verify: (returnTo?: string) => (returnTo ? `/verify?returnTo=${encodeURIComponent(returnTo)}` : '/verify'),
  verifyCode: () => '/verify/code',
  verifyResult: () => '/verify/result',
  sellerFees: (draftId?: Id) => (draftId ? `/seller/fees?draftId=${encodeURIComponent(draftId)}` : '/seller/fees'),
  checkout: (orderId: Id) => `/checkout/${encodeURIComponent(orderId)}`,
  paymentResult: (orderId: Id) => `/payment/${encodeURIComponent(orderId)}/result`,
  billing: () => '/billing',
} as const;

// ───────────────────────── 發布欄位規則（集中維護；團隊自訂，非教師或校方規定） ─────────────────────────

export const LISTING_LIMITS = {
  titleMax: 200,
  editionMax: 100,
  authorMax: 100,
  descriptionMax: 2000,
  priceMin: 1,
  priceMax: 999_999,
  courseUsesMin: 1,
  courseUsesMax: 10,
  teacherNameMax: 100,
  courseNameMax: 100,
  /** 契約未定，5 號暫定 */
  sourceNoteMax: 200,
  academicYearMin: 100,
  academicYearMax: 200,
  chapterNumberMin: 1,
  chapterNumberMax: 999,
  chapterTitleMax: 100,
  noteTextMax: 1000,
  photosPerChapterMax: 5,
  /** 契約未定，5 號暫定 */
  defectsMax: 20,
  /** 契約未定，5 號暫定 */
  defectTextMax: 200,
} as const;
