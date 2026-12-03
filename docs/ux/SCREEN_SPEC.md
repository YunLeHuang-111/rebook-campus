# 買家畫面規格（UX-02／UX-03）

畫面基準 402×874；24px 邊距；360px 以下改 16px。截圖見 [DEMO_SCREENS](DEMO_SCREENS.md)。

## SearchPage `/search`

- 頂列：返回＋pill「Book title」框（也比對作者、版次、老師、課程）。
- 「Refine your search」篩選面板（Figma 04 底色、圓角、Apply 主按鈕、Reset）：College 學院、Department 科系（依學院過濾）、Teacher（選填）、Course（選填；建議含該系必修課）、Book edition、價格雙滑桿、Trade status 籌碼。
- **學年度、學期不在搜尋頁**（使用者 2026-12-02 決定），只在書籍詳情顯示；商品卡也不顯示學年學期。
- 結果區：`N books found`、可逐一移除的已選條件、Clear filters、說明「需符合同一筆課程紀錄」、無結果 EmptyState。
- **精準規則**：老師／課程／學年度／學期／版次必須同一筆 CourseUse 命中（app/src/features/buyer/matching.ts）。文字欄位 trim、不分大小寫、「包含」比對；學年度、學期相等；版次正規化後相等。**待 5 確認 catalog.search 採相同規則。**卡片會顯示命中的那一筆並標 `Exact match`；若服務回傳的商品沒有任何單筆符合，卡片顯示紅字警示而非假裝命中。

## 商品卡 ListingCard

`[交易燈號 rail 46px | 書封 62×80 | 資訊]`，卡片左緣 4px 狀態色條。資訊：書名、版次・賣家、老師・課程、學年學期、來源徽章（Seller-reported／Demo data，絕不寫官方指定）、其他紀錄數、書況摘要、價格（sold 加刪除線）。老師／課程空白顯示 `Teacher not provided`（斜體淡色）。

## BookDetailPage `/books/:listingId`

返回列 → 書封區 → **左側燈號 panel＋書名／版次／價格／狀態中英文** → reserved／sold 提示 → Teacher & course use（所有 CourseUse；上一次搜尋命中者綠框「Matches your search」）→ Chapter condition → About this book＋Other defects → 賣家列 → 黏底操作列（Guide＋主按鈕）。

## 書況呈現（ChapterConditionList）

- 揭露徽章：Fully disclosed／Not fully disclosed · 未完整揭露／Not disclosed · 未揭露；附總章數或「Total chapters not stated」。
- 「Chapters with markings」錨點清單，可直接跳到第 3、5、8 章。
- 逐章三個獨立欄位：Highlighting None/Some/Heavy、Exercises Blank/Partial/Answered、Notes None/Some/Heavy；非預設值加粗。noteText 引號顯示；照片最多 5 張縮圖。
- totalChapters 已知時，1..N 中未填章節顯示 `Not described · Unknown — may have highlights, answers or notes`（虛線框）。**不會把缺資料顯示成 None。**
- 無章節資料：`No chapters described. Condition is unknown — ask the seller.`

## ConditionGuidePage `/condition-guide`

三維度各自說明＋提示「有筆記不等於不值得買」；揭露程度三態；「左側燈號是交易狀態，不是書況」。

## HomePage `/`（依 design/figma-2026-12-02/00-home.png）

- 標題「ReBook NCCU」32px 品牌棕＋右側鈴鐺（通知不在 MVP，鈴鐺導向 /messages，不顯示假未讀數）。
- 搜尋 pill（placeholder 改為 title, course or teacher；資料沒有 ISBN）。
- **Find by Course**：All Courses → `/browse`；Required Courses → `/browse/required`；Popular Courses → `/browse/popular`。
- **Browse by Department**：MIS／STAT／PSY／ECON → `/departments/mis` 等科系書架；See All → `/departments`（全部學院與科系）。
- **Latest Textbooks**：最新 4 筆，使用共用 ListingCard（左側燈號）。Figma 寫 Popular Textbook，但沒有熱門度資料，故改名。

## 書架頁（使用者 2026-12-02 要求：方塊點進去像書店一樣陳列書籍，不是搜尋頁）

| 路由 | 頁面 | 內容 |
| --- | --- | --- |
| `/browse` | BrowsePage | 全部書籍兩欄網格（BookTile），可依學院篩選、依最新／價格排序 |
| `/browse/required` | BrowsePage | 已建必修清單的科系，各系依必修課分列書籍 |
| `/browse/popular` | BrowsePage | 「目前刊登數最多的課程」前 8 名（明示定義，非瀏覽量或銷量） |
| `/departments` | DepartmentsPage | 12 學院、43 個學士班單位，顯示各系書數 |
| `/departments/:id` | DepartmentPage | Required 必修／Elective 選修切換；每門課一列橫向書籍；必修課沒書的列在「No books listed yet」；附必修清單來源。未建必修清單的系明示「尚未建立」，選修頁仍列賣家填報的課程 |

BookTile：直式卡片，[燈號 rail｜書封] 在上，書名（兩行）、版次、課名、價格在下；左緣狀態色條。

## 政大學院、科系、必修課（app/src/reference/nccu.ts）

- 學院／科系：政大 114 學年度第 2 學期教學單位清單附表三（學士班），12 學院、43 個單位（原表 49 含學籍分組）。
- 必修課：只收錄已查到公開來源的系——經濟（課程地圖）、資管（108 課程手冊）、會計（108 手冊，部分）、統計（108 手冊）、心理（115 學年起科目表）。版本年份不一，**不是**本學期正式必修科目表。其他系待補。
- **不收錄真實教師姓名**：示範商品是虛構的，把真實老師和虛構書單綁在一起等於捏造教師用書（違反團隊規則）。示範老師一律標「（虛構）」或「未提供」；正式資料由賣家刊登時填寫並標 Seller-reported。
- 書名／作者為公開出版品；「哪本書對應哪門課」是示範資料（sourceType: demo）。

## 科系、學院（契約外選填欄位）

`CourseUse.department?`（科系 id，例如 `econ`、`mis`）供科系篩選；買家頁使用 `BuyerQuery.department?`、`BuyerQuery.college?`（學院 id），URL 參數為 `dept`、`college`。這兩個前端條件不傳入 catalog `SearchQuery`，而是在 catalog 搜尋結果中以同一筆 `CourseUse` 過濾。沒填顯示「Department not provided」。

## 登錄、驗證、個人化（使用者 2026-12-02 要求可預覽）

| 路由 | 頁面 | 說明 |
| --- | --- | --- |
| `/verify`、`/verify/code?challenge=…` | VerifyPrototype（6 號頁的 4 號原型） | Figma 01：品牌標誌、Welcome、學生信箱＋Send code、六格驗證碼（可貼上、自動跳格、Backspace 回上一格）、Resend 倒數、到期倒數、Verify & continue。醒目標示示範碼 123456、不寄信、非正式 NCCU 驗證。challenge id 在 URL＋sessionStorage，重整可續 |
| `/verify/result` | VerifyResultPrototype | 成功顯示「Demo verified · 示範驗證完成」；第一次 → Set up your bookshelf；已有偏好 → Continue 回 returnTo |
| `/onboarding/preferences` | PreferencesPage（4 號，features/buyer） | Figma 02：Skip for now、兩段進度條、Make it your bookshelf、驗證徽章；科系改為「學院下拉＋該院科系籌碼」（政大全部科系）；興趣 6 個籌碼；Explore books 回 returnTo 或首頁。存在 localStorage `rebook.buyer.prefs`；首頁顯示「Your department」捷徑 |

驗證規則由 stub auth 服務執行（不只是停用按鈕）：信箱格式、新信箱建立未驗證示範身分、5 分鐘到期、60 秒重寄、5 次錯誤、重寄使舊碼失效、驗證碼單次使用。數值依 6 號任務書暫定，6 號正式 auth 合併後以 6 號為準。興趣目前只儲存，尚未影響推薦。

## 搜尋頁返回鍵

一律回首頁 `/`（使用者 2026-12-02 決定），不是瀏覽器上一頁。

## 4 號設計原型（5 號路由暫用）

> 2026-12-03：5、6 號正式頁已合併並接上路由（features/seller、chat、auth、billing），原型檔已刪除；下表保留為設計規格，元件名改看各 feature 的 `*Page`。共用樣式在 app/src/styles/pages.css。

使用者決定：聊天室、個人頁、販售頁由 4 號先做**設計原型**，每頁頂部標示「Design prototype by role 4」；5 號負責正式頁並沿用原型。

| 路由 | 原型 | Figma | 重點 |
| --- | --- | --- | --- |
| /sell、/sell/:draftId/edit（編輯草稿） | ListingFormPrototype | 07 | 封面（本機 data URL ≤400 KB）、書名、版次＋書價、作者、描述；老師用書紀錄（科系、老師、課程、民國學年度、學期、來源備註，最多 10 筆，版次跟商品一致）；逐章書況（揭露程度、總章數、可增刪章節、一鍵補 1–N 章）；其他瑕疵或「No known defects」；Save draft／Preview listing。Preview 跑 validation.ts（契約發布欄位規則），錯誤列在頂部並保留輸入 |
| /sell/:draftId/preview | ListingPreviewPrototype | — | 買家看到的卡片、課程紀錄、章節；未通過驗證列問題；未驗證 → /verify?returnTo=預覽；已驗證 → `/seller/fees?draftId=…&revision=…`（6 號）。**不在此發布、不產生金額** |
| /sell/:listingId/success | ListingSuccessPrototype | 10 | 只有 publicationStatus=published 才顯示成功，否則「Not published yet」 |
| /profile | ProfilePrototype | 08 | 身分＋「Demo verified · 示範驗證完成」、統計（Active／Sold／Drafts，取代沒有資料的評分）、Published／Drafts 切換；已發布卡片下方交易狀態按鈕（available↔reserved、→sold 需二次確認、sold 終態）；選單 My messages／Listing fees & payments（/billing）／Condition guide |
| /messages（?filter=selling） | InboxPrototype | 09 | 搜尋對話、All／Buying／Selling、對方縮寫頭像、書名・價格・保留／售出、最後訊息、時間 |
| /messages/:id | ChatPrototype | 06 | 對方名稱、商品摘要（inline 燈號）可回詳情；右側深棕＝目前使用者；保留／售出提示；快速回覆；底部輸入列（Enter 送出、Shift+Enter 換行、≤2000 字、失敗保留輸入）；未驗證改顯示驗證按鈕；賣家可連到個人頁改狀態 |

Figma 有但未做（無契約資料）：收藏（Saved books、愛心）、偏好設定、賣家評分、已讀、約面交卡片。

## 5 號契約確認（2026-12-03）

2026-12-02 合併 5 號服務（PR #10–#13）後的狀態：

- ✅ 「無已知瑕疵」改用 5 號契約的 `noKnownDefects: boolean`。
- ✅ 搜尋文字欄位採「包含」比對：5 號 `matchesQuery` 與 4 號 `matching.ts` 一致（有測試逐筆比對）。
- ✅ `listOwnOrders` 回傳陣列（5 號契約已標註）。
- ✅ 賣家／對話對象名稱：不加欄位，改以 userId 查示範身分（`ui/people.ts`，App 換成 auth 的查詢；chat 用 `ChatDeps.getUser`）。
- ✅ **接受 `CourseUse.department?` 與 `CourseUseInput.department?` 為選填向後相容欄位**。5 號確認：它只供學院／科系陳列與篩選；篩選在 catalog 結果上檢查同一筆 `CourseUse`，不改 `SearchQuery` 的老師用書精準搜尋規則。`saveDraft` 會 trim 並轉小寫後保存非空代碼；空值省略，舊商品與未提供科系資料維持可用。
- ✅ **接受 `CatalogOptions.seedListings?` 示範商品工廠**。App 可用它為展示注入 `app/demoShelf.ts` 的依科系示範書；不傳時 catalog 沿用 `getDemoListings`，既有自檢資料來源不變。Fixtures 中會計學與個體經濟學示範紀錄使用 `acct`／`econ` 代碼；這些仍是虛構展示資料。
