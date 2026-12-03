# 使用流程與路由交接（UX-01）

路由表在 app/src/app/routes.ts；App 讀參數後以 props 傳入。導覽一律 `navigate(path)`。

## 1. 買家：老師用書搜尋 → 詳情 → 聯絡

1. `/` 首頁：搜尋框 → `/search?q=…`；Find by Course 方塊 → `/browse`、`/browse/required`、`/browse/popular`；科系方塊 → `/departments/:id`；See All → `/departments`。書架頁點書 → `/books/:id`。
2. `/search`：篩選存在 URL（`q, college, dept, teacher, course, edition, min, max, status`；舊連結的 `year, semester` 仍可解析但畫面不再提供），重新整理、返回都保留。
3. 點卡片 → `/books/:listingId`。返回鍵在站內走瀏覽器上一頁（保留篩選），從外部進入則回 `/search`。
4. 詳情主按鈕依序判斷：
   - 自己的商品 → `Manage in my profile` → `/profile`（5）
   - 已有對話（含已售出）→ `Continue chat`／`Open existing chat` → `/messages/:id`（5）
   - sold → 停用 `Sold · new chats closed`
   - 未登入或 `unverified` → `/verify?returnTo=/books/:id`（6）
   - 其他 → `chat.getOrCreateConversation(listingId)` → `/messages/:id`；服務回 `UNVERIFIED` 也導向驗證；其他錯誤顯示文字。按鈕 loading 期間不重送。
   - reserved：按鈕為 `Ask the seller anyway`，上方顯示保留中提示。

## 1b. 新使用者：登錄 → 驗證 → 個人化

`/verify` 輸入信箱 → Send code → `/verify/code?challenge=…` 輸入 123456 → `/verify/result` → 第一次：`/onboarding/preferences` → Explore books → returnTo 或首頁。目前接 4 號原型；6 號正式驗證頁合併後，6 號在成功後導向 `/onboarding/preferences?returnTo=…`（若尚無偏好）即可沿用。

## 2. 驗證返回（6 實作頁面）

- 進入點一律 `/verify?returnTo=<encoded 站內路徑>`。App 用 `safeReturnTo` 過濾後以 prop **`returnTo`**（已解碼、只會是已知站內路由、不會是 /verify*）傳給 `VerifyEmailPage`。外部網址、`//x`、未知路徑會被丟棄（returnTo 為 undefined）。
- 6 號在 `/verify/code`、`/verify/result` 之間自行保存 returnTo（auth 服務或 query 皆可）；成功後 `navigate(returnTo ?? '/')`。使用者回到商品頁後**自己再按**聯絡（不自動代送）。
- `/verify/code?returnTo=…`、`/verify/result?returnTo=…` 也會收到同一個 `returnTo` prop。

## 3. 賣家：刊登 → 收費 → 付款 → 發布 → 聊天（5／6）

`/sell`（5；**真實驗證模式下未驗證先顯示「Sign in to sell」→ `/verify?returnTo=/sell`**，見 QA-003）→ 存草稿 → `/sell/:draftId/preview`（5）→ 未驗證則 `/verify?returnTo=/sell/:draftId/preview`（課堂模擬模式）→ `/seller/fees?draftId=…`（6，頁面自己從 search 讀 draftId）→ `/checkout/:orderId`（6）→ `/payment/:orderId/result`（6，成功後呼叫 5 的 `publishPaidDraft`）→ `/sell/:listingId/success`（5）→ `/profile`（5，保留／售出）→ 燈號同步回搜尋與詳情（4 只讀 `listing.tradeStatus`，不另存）。

## 底部導覽

Home／Search／Sell／Chat／Profile 由 App 渲染。隱藏：`/messages/:id`、`/verify*`、`/checkout/:id`。其餘頁的作用中分頁見 App.tsx `NAV_TAB`。

## 個人頁：編輯與登出

`/profile` →「Edit profile」（筆圖示）改名字、科系（信箱不能改）→ Save →「Profile saved.」。最下方「Sign out」登出政大帳號與示範身分（不刪商品與聊天）→ 回首頁；再進 `/profile` 顯示「You’re signed out」與登入按鈕。

## 頁面接線（2026-12-03）

所有契約路由都已接到 5、6 號的正式頁（features/seller、chat、auth、billing）；4 號設計原型已刪除。新增或替換頁面時，在 app/src/App.tsx 的 `PAGES` 改對應項目並請 4 號審。

## 新增的 4 號路由（契約外，需同步 PARALLEL_CONTRACT）

`/browse`、`/browse/:collection`（required｜popular）、`/departments`、`/departments/:departmentId`、`/onboarding/preferences`，皆屬 features/buyer。4 號為路由維護者，下次三人對契約時補進「路由與頁面 exports」表。

## 2026-12-03 新增：收藏、通知、隱私權說明（4 號）

| 路由 | 頁面 | 從哪裡進入 |
| --- | --- | --- |
| `/favorites` | FavoritesPage「我的收藏」 | 我的頁面 → 我的收藏（旁邊顯示收藏數） |
| `/notifications` | NotificationsPage「通知」 | 首頁右上小鈴鐺（紅色數字＝未讀通知數） |
| `/privacy` | PrivacyPage「隱私權說明」 | 登入頁信箱欄位下方的小字連結 |

- **收藏**：書籍詳情頁標題右側的愛心按鈕（自己的書不顯示）。沒登入時按下會先去驗證，完成後回到這本書。收藏依使用者存在本機（`rebook.favorites.<使用者 ID>`），最多 200 本；已下架的書仍列在我的收藏，可自行移除。
- **通知**：只有兩種——別人新上架的書、收藏的書已售出。第一次使用時把當下的書架當作基準，不會一次通知全部舊書。開首頁、開通知頁時檢查，首頁另外每 30 秒檢查一次；不是即時推播。開通知頁就把通知標成已讀。存在本機（`rebook.notices.<使用者 ID>`），最多保留 50 則。
- **隱私權說明**：依目前程式實際的資料處理撰寫（信箱只用於驗證、示範資料存在瀏覽器、模擬付款不存卡片資料）。資料處理方式改變時要一起更新。
