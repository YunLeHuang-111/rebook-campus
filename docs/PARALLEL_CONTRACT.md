# 三人平行開發契約 v2

本文件是可直接照做的介面約定，不是已存在的 app／API。MVP 採 React＋TypeScript＋Vite、瀏覽器本機持久化、模擬 auth／payment。這是為平行工作選定的起步方案；若團隊改方案，三人先同步此契約，不能各建一套框架。

## 檔案所有權與最小啟動批次

| 主責 | 可獨立製作的檔案 | 集中維護檔案 |
| --- | --- | --- |
| 4 | app/src/features/buyer/、app/src/ui/、app/src/styles/、design/、docs/ux/ | app 的 package.json／lockfile、Vite／TS 設定、index.html、src/main.tsx、src/App.tsx、路由、tokens |
| 5 | app/src/features/seller/、app/src/features/chat/、app/src/services/catalog.ts、app/src/services/chat.ts、app/src/services/storage.ts、app/src/fixtures/、docs/engineering/ | app/src/contracts.ts；所有資料結構更新先同步 4、6 |
| 6 | app/src/features/auth/、app/src/features/billing/、app/src/services/auth.ts、app/src/services/billing.ts、docs/qa/、docs/research/、docs/presentation/ | app/src/config/fees.ts、驗證／付款資料與流程；跨模組測試主責 |

啟動批次（優先小 PR，目標最初半天內，非課程截止）：4 提交可啟動 shell、tokens、共用元件初版及暫代頁；5 同時提交 contracts／storage／fixtures；6 同時依本文撰寫 auth／billing adapter、頁面及驗證案例。模組可先在自己的暫代 harness 測試，接正式 shell 時刪除 harness，不要另建第二套 app 或修改他人的 lockfile。4 合併路由前先對齊 exports；任何人缺輸入可依本契約寫 stub 並標明替換位置，不必等所有設計或所有 API 完成。

## 路由與頁面 exports

所有頁面 named export；以 React props 傳服務及導覽，feature 不直接 import App 或另一個 feature 內部。

| 主責 | 頁面／路由 | export |
| --- | --- | --- |
| 4 | /、/search、/books/:listingId、/condition-guide | HomePage、SearchPage、BookDetailPage、ConditionGuidePage |
| 5 | /sell、/sell/:draftId/preview、/sell/:listingId/success、/profile、/messages、/messages/:conversationId | ListingFormPage、ListingPreviewPage、ListingSuccessPage、ProfilePage、InboxPage、ChatPage |
| 6 | /verify、/verify/code、/verify/result、/seller/fees、/checkout/:orderId、/payment/:orderId/result、/billing | VerifyEmailPage、VerifyCodePage、VerifyResultPage、SellerFeesPage、CheckoutPage、PaymentResultPage、BillingHistoryPage |

契約外新增（不影響 5／6 的頁面與服務，記錄於 docs/ux/USER_FLOWS.md）：4 號 `/browse`、`/browse/:collection`、`/departments`、`/departments/:departmentId`、`/onboarding/preferences`、`/favorites`、`/notifications`、`/privacy`（BrowsePage、DepartmentsPage、DepartmentPage、PreferencesPage、FavoritesPage、NotificationsPage、PrivacyPage）；5 號 `/sell/:draftId/edit`（ListingFormPage）。

每個 feature 提供 index.ts 匯出頁面。路由參數由 App 讀取後傳 props；導覽一律 `navigate(path: string): void`。登入返回只允許站內已知路由，不使用任意外部 return URL。

共用 `PageDeps = { services: Services; navigate: (path: string) => void }`；各頁額外 props：詳情 listingId，預覽 draftId，成功 listingId，聊天 conversationId，結帳／付款結果 orderId；驗證流程 returnTo、email 可由 auth 服務保存。額外 props 的確切 TS 宣告由 5 在 contracts.ts 集中輸出，4、6 同日核對。

## 共用型別

5 將下列語意落實到 contracts.ts；欄位新增用向後相容做法，移除／改名需三人確認。

| 型別 | 欄位與規則 |
| --- | --- |
| User | id、displayName、email（虛構）、verificationStatus: unverified／demoVerified；沒有真實 verified |
| CourseUse | id、teacherName、courseName、academicYear: number（民國學年度，例如115）、semester: first／second／summer、edition、sourceType: sellerReported／demo、sourceNote、department?: string（選填科系代碼）；同本書可對應多筆 |
| ChapterCondition | chapterNumber: 正整數、chapterTitle、highlighting: none／some／heavy、exercises: blank／partial／completed、notes: none／some／heavy、noteText、photoUrls: string[] |
| Listing | id、sellerId、title、author、edition、priceTwd（正整數書價）、description、coverUrl、courseUses: CourseUse[]、chapterConditions: ChapterCondition[]、chapterDisclosure: complete／partial／unknown、totalChapters: 正整數或null、defects: string[]、tradeStatus: available／reserved／sold、publicationStatus: draft／pendingPayment／published、revision: number、createdAt、updatedAt |
| VerificationChallenge | id、userId、email、expiresAt、resendAfter、attemptsRemaining、status: pending／expired／completed；不收證件 |
| FeeQuote | draftId、revision、amountTwd（整數）、currency: TWD、pricingVersion；唯一費率來源由6維護 |
| FeeOrder | id、sellerId、draftId、revision、amountTwd、currency: TWD、pricingVersion、status: pending／processing／succeeded／failed／cancelled、providerMode: mock、createdAt；不能由頁面傳入任意金額 |
| Conversation | id、listingId、buyerId、sellerId、createdAt；三欄組合唯一 |
| Message | id、conversationId、senderId、text、createdAt；trim後非空，最多2000字 |

學年度不是印刷年，也不是賣家購書年。115學年度的上下學期都存 academicYear=115；另存 semester。示範資料以來源標示，不能推斷實際老師用書。edition 代表該本實體書版次；courseUses 的 edition 必須一致，不能同一商品聲稱是兩個不同版次。

未逐章填寫不代表無劃記：complete 需有聲明總章數且1至總章均有資料；partial／unknown 在詳情顯示「未完整揭露」，缺章顯示未知。章節編號不得重複，至少提供一本含第3章劃記、第5章已作答、第8章筆記的展示商品。

### 發布欄位規則（起步預設，集中維護）

草稿可不完整；進付款前及正式發布時都需通過相同驗證。以下為本團隊實作規則，非教師或校方規定。

| 欄位 | 初版驗證 |
| --- | --- |
| title／edition | trim後必填；書名1–200字、版次1–100字 |
| author／description | 作者可空、最多100字；描述可空、最多2000字 |
| priceTwd | 正整數，1–999999；這是書價，上架費另取fees設定 |
| courseUses | 至少1筆完整對應、最多10筆；每筆teacherName／courseName各1–100字、academicYear為100–200整數、semester為既定enum；edition與商品一致 |
| chapterConditions | 可先不填但必須標unknown；章號1–999正整數、不重複；章名最多100字、noteText最多1000字；每章最多5張照片 |
| totalChapters／chapterDisclosure | complete時totalChapters必填且逐章齊全；partial至少1筆；unknown可無章節，不能寫無劃記 |
| 圖片與瑕疵 | 缺封面用共用placeholder；本地照片可用受限大小的展示資產／本機data URL，5記錄實際容量限制及失敗回饋；defects至少明確選無已知瑕疵或列出內容 |

查詢目錄可保留來源不完整的舊示範資料，但不得被當作老師精準命中；新上架付款前必須填完整用書對應。若老師用書尚未確認，先存草稿，不自動代填虛構教師。

## 服務 ports（全部非同步）

共用回傳 `Promise<Result<T>>`，Result 為 `{ok:true,data:T}` 或 `{ok:false,error:{code:string,message:string}}`。頁面處理 loading、error、empty；不吞錯誤。Services 組成 catalog／chat（5）＋auth／billing（6），由4在 App 注入。

| 服務 | 約定方法與責任 |
| --- | --- |
| catalog | search(query: {keyword?,teacherName?,courseName?,academicYear?,semester?,edition?,minPrice?,maxPrice?,tradeStatus?}) → Listing[]；getListing(id) → Listing；saveDraft(input, expectedRevision?) → Listing；getOwnListings() → Listing[]；setTradeStatus(id,status) → Listing；publishPaidDraft(draftId,orderId) → Listing |
| chat | getOrCreateConversation(listingId) → Conversation；listConversations() → Conversation[]；listMessages(conversationId) → Message[]；sendMessage(conversationId,text) → Message |
| auth | getCurrentUser() → User或null；selectDemoUser(userId) → User；beginVerification(email) → VerificationChallenge；verifyCode(challengeId,code) → User；resendCode(challengeId) → VerificationChallenge |
| billing | quoteListingFee(draftId) → FeeQuote；createOrder(draftId) → FeeOrder；getOrder(orderId) → FeeOrder；simulatePayment(orderId,outcome: success／failure／cancel) → FeeOrder；listOwnOrders() → FeeOrder；getPaidEntitlement(draftId,orderId,revision) → {paid:boolean} |

5 統一定義 SearchQuery、DraftInput（不允許頁面直接寫 publicationStatus）、Services、Result、PageDeps 型別。服務自行取目前使用者，不能只信任 UI 傳 sellerId。資料存取用 storage adapter；禁止各 feature 直接修改別人的 localStorage key。

避免循環依賴：5 的 catalog 建構子接受 `getCurrentUser` 與 `getPaidEntitlement` callbacks；6 的 billing 建構子接受 `getDraft`、`getCurrentUser` callbacks；在 App 組合。payment 不 import seller UI，catalog 不 import billing UI。

錯誤碼至少包含 NOT_FOUND、VALIDATION_ERROR、UNVERIFIED、FORBIDDEN、CONFLICT、PAYMENT_REQUIRED、PAYMENT_FAILED、CODE_INVALID、CODE_EXPIRED、RESEND_TOO_SOON、STORAGE_ERROR；付款／驗證失敗不得被當成功。auth／billing 自己管理資料寫入，catalog 自己管理發布狀態。

## 搜尋、交易及付款規則

搜尋文字 trim、不分大小寫；多個篩選是 AND。老師＋課程＋學年＋學期＋版次必須匹配同一筆 CourseUse，不能把兩筆紀錄的欄位拼成假的精準結果。沒有老師／課程目錄時用示範目錄，未知項可標「未提供」，不預設任何老師。

`CourseUse.department` 是選填顯示／篩選欄位，不屬於老師用書精準搜尋條件。新增或篩科系時，必須以同一筆 `CourseUse` 為單位；缺值代表科系未知。App 組合 catalog 時可用 `CatalogOptions.seedListings` 注入額外展示商品；未提供時仍使用服務預設 fixtures。5 號於 2026-12-03 確認此向後相容補充。

交易燈號放商品卡最左側、書封左邊，詳情主區左側也顯示。綠 available、黃 reserved、紅 sold；必須搭配文字或圖示，不能用顏色當唯一資訊。開聊天不自動變黃，只有賣家明確設保留；本次 UI 允許 available↔reserved、available／reserved→sold，sold 為終態，重上架列後續。黃可詢問但提示保留中；紅不開新對話，原對話可讀且可詢問售後。

上架：draft → pendingPayment → published。驗證未完成導向 /verify，成功返回原步驟。quote 由6的fees設定產生；訂單綁 sellerId＋draftId＋revision＋amount＋pricingVersion。重按付款不建重複有效訂單，成功不可再扣款；付款失敗／取消保留草稿並可重試。simulatePayment 僅模擬交易，頁面必須醒目標示。

6 完成付款後呼叫5的 publishPaidDraft；5 再檢查本人、demoVerified、成功 entitlement 及 revision，冪等發布一次。支付成功但發布失敗需顯示「已付款、發布待重試」，只重試發布不再付款。待付款草稿編輯後 revision+1，舊訂單不能發布新版本；已支付未發布時先完成發布或明確處理版本衝突，不默默再次收費。pendingPayment 的價格不是正式公開資料，搜尋只返回 published。

本機示範的身分／付款不能防止使用者自行改儲存資料，不宣稱正式安全驗證或真實支付。

## 聯合展示資料與整合門檻

5 提供兩位老師、兩門課、兩學年度、不同版次、同書不同賣家、三種交易狀態、逐章揭露與未揭露商品及草稿；6 提供未驗證／已示範驗證身分與付款情境，皆虛構。預設值及 fixtures 不能宣稱為政大真實課程資料。

先合 contracts＋shell，再各 feature PR，不等整個模組完工才合併。每人先自測；交叉檢查：4檢6頁風格，5檢4搜尋資料，6檢5刊登聊天；6最後跑全流程，4最終確認視覺。每個 PR 附 SHA、如何開啟、實際驗證與限制。
