# 展示畫面（買家）

本機 `cd app && npm install && npm run dev` → <http://localhost:5173>。目前為 stub 示範資料（全部虛構）。預設身分 Wayne Huang（未驗證）。2026-12-03 起首頁不再顯示示範身分框，改到不公開的 `/demo` 頁切換（網站上沒有連結，由展示者直接輸入網址）。

| 畫面 | 網址 | 截圖 |
| --- | --- | --- |
| 首頁（Figma 00） | `/` | [402](assets/402-home.png) |
| All Courses 書架 | `/browse` | [402](assets/402-browse.png) |
| Required Courses | `/browse/required` | [402](assets/402-required.png) |
| Popular Courses（刊登數最多） | `/browse/popular` | [402](assets/402-popular.png) |
| 全部學院與科系 | `/departments` | [402](assets/402-departments.png) |
| 經濟學系書架（必修） | `/departments/econ` | [402](assets/402-dept-econ.png) |
| 資管系書架 | `/departments/mis` | [402](assets/402-dept-mis.png) |
| 尚未建立必修清單的系（歷史） | `/departments/history` | [402](assets/402-dept-history.png) |
| 學院／科系搜尋 | `/search?dept=mis` | [402](assets/402-search.png) |
| 老師＋115 上學期精準搜尋 | `/search?teacher=王示範&year=114&semester=first` | [402](assets/402-search.png)、[360](assets/360-search.png) |
| 無結果（錯版次） | `/search?teacher=陳範例&edition=第13版` | [402](assets/402-search-empty.png) |
| 完整揭露：第3章劃記、第5章作答、第8章筆記 | `/books/listing-demo-acc14-a` | [402](assets/402-detail-complete.png)、[360](assets/360-detail-complete.png) |
| 部分揭露＋保留中 | `/books/listing-demo-acc14-b` | [402](assets/402-detail-partial-reserved.png) |
| 已售出 | `/books/listing-demo-acc13-b` | [402](assets/402-detail-sold.png) |
| 未揭露＋已售出 | `/books/listing-demo-acc13-b` | [402](assets/402-detail-unknown.png) |
| 書況指南 | `/condition-guide` | [402](assets/402-guide.png) |
| 驗證暫代頁（帶 returnTo） | `/verify?returnTo=/books/listing-demo-acc14-a` | [402](assets/402-pending-verify.png) |

截圖為整頁截圖，固定的底部導覽與黏底按鈕會出現在圖中段，實際瀏覽時在畫面底部。

## 4 號設計原型（5 號正式頁合併前）

切換成「示範賣家 阿哲」（首頁最下方 Demo identity）再看：

> 2026-12-02 起 catalog／chat 已改用 5 號正式服務與示範資料（`listing-demo-*`、`user-demo-*`）；本頁截圖為整合前所拍，畫面結構相同、資料不同。

| 畫面 | 網址 | 截圖 |
| --- | --- | --- |
| 販售（Figma 07） | `/sell` | [402](assets/402-sell.png) |
| 刊登預覽 | 販售頁填完按 Preview listing | [402](assets/402-preview.png) |
| 自己的商品詳情 | `/books/listing-demo-acc14-a` | [402](assets/402-detail-own.png) |
| 個人頁（Figma 08） | `/profile` | [402](assets/402-profile.png) |
| 訊息列表（Figma 09） | `/messages` | [402](assets/402-inbox.png) |
| 聊天室（Figma 06） | `/messages/conv-demo-buyer-acc14-b`（切換成示範買家 小安） | [402](assets/402-chat-viewport.png) |

要從頭重來：首頁 Demo identity 的「Reset demo data」。

## 登錄 → 驗證 → 個人化（Figma 01、02）

首頁最下方 Demo identity 按「Try sign-up flow」，或直接開 `/verify`。示範碼 **123456**，不寄真信。

| 畫面 | 網址 | 截圖 |
| --- | --- | --- |
| 登錄／寄碼（Figma 01，6 號頁的原型） | `/verify` | [402](assets/402-verify.png) |
| 輸入驗證碼 | `/verify/code?challenge=…` | [402](assets/402-verify-code.png) |
| 驗證結果 | `/verify/result` | [402](assets/402-verify-result.png) |
| 個人化（Figma 02） | `/onboarding/preferences` | [402](assets/402-preferences.png) |

## 2026-12-03 新增（中文介面、Doris Huang 示範身分）

語言在「我的頁面 → 語言 · Language」切換。

| 畫面 | 網址 | 截圖 |
| --- | --- | --- |
| 登入頁：隱私權說明小字連結 | `/verify` | [402](assets/402-zh-verify-privacy.png) |
| 隱私權說明 | `/privacy` | [402](assets/402-zh-privacy.png) |
| 首頁鈴鐺未讀數 | `/` | [402](assets/402-zh-home-bell.png) |
| 通知（新書上架、收藏的書已售出） | `/notifications` | [402](assets/402-zh-notifications.png) |
| 訊息頁未讀數 | `/messages` | [402](assets/402-zh-inbox-unread.png) |
| 書籍詳情：收藏愛心 | `/books/demo-psy-dev` | [402](assets/402-zh-detail-favorite.png) |
| 我的收藏 | `/favorites` | [402](assets/402-zh-favorites.png) |
| 我的頁面：我的收藏、語言設定 | `/profile` | [402](assets/402-zh-profile-language.png) |
| 練習刷卡結帳 | 上架費頁 → 前往結帳 | [402](assets/402-zh-checkout-card.png) |

鈴鐺與通知截圖是先模擬「有 4 本新書上架」再拍的（第一次使用只建立基準、不會有通知）。

Figma 對照圖（左 Figma 匯出、右 App，402 寬、英文介面）：[assets/figma-compare/](assets/figma-compare/)。

## 2026-12-03 展示版調整

- 移除頂端「示範資料／模擬付款」橫幅與首頁示範身分框，畫面與實際使用相同；示範帳號改在 `/demo` 切換、重設示範資料。
- 示範帳號：Doris Huang（賣家，有刊登與對話）、Alex Chen（賣家）、Princess Chen（買家）、Wayne Huang（未驗證，展示驗證流程）。皆為虛構、只存在瀏覽器。
- 新增 12 本書（企管、國貿、金融、財管、資科、英文、法律、政治、新聞、社會），其中 9 本附章節書況；原示範書改為「賣家填報」顯示。示範資料版本更新後，瀏覽器裡的示範書與示範對話會自動換成新版一次；使用者自己刊登的書、自己開的對話與付款紀錄都會保留（`app/src/app/services.ts` 的 `mergeSeed`）。對示範書做的變更（例如把示範書標成已售出）會回到新版內容。
- 聊天室每 5 秒自動更新，不再需要「切換身分後重新整理」的提示。
- 手機輸入框字級 16px，避免 iPhone 點輸入框時自動放大。

## 我的頁面統計列（2026-12-03）

- 統計列改為四格：上架中、已售出、草稿與未付款、收藏。
- 每格都可以點：
  - 上架中：切到「已發布」分頁並捲到書單。
  - 已售出：捲到第一本已售出的書；已售出的書排在最後。
  - 草稿與未付款：切到「草稿」分頁。
  - 收藏：前往我的收藏。
- 點了之後焦點會移到書單標題或那本書，鍵盤和螢幕閱讀器使用者也能接著操作。

## 分享連結的入口（2026-12-03）

- 打開網址（`/`）時，未登入（訪客或未驗證）會直接換到登入頁 `/verify?returnTo=/`；登入後回首頁。
- 已登入（政大帳號或已驗證的示範帳號）會直接進首頁。
- 轉址用 replace，按「上一頁」不會在首頁與登入頁之間來回跳。
- 實作：`app/src/app/HomeGate.tsx`、`useLocation.ts` 的 `redirect`；測試：`app/src/app/homeGate.test.tsx`。
- 測試帳號：`/demo` 頁選 Doris Huang／Alex Chen（賣家）、Princess Chen（買家），不需要信箱；Wayne Huang 未驗證，會被帶到登入頁。

## 依科系瀏覽與出售狀況排序（2026-12-03）

- 首頁「依科系瀏覽」：第一格是使用者在偏好或個人檔案設定的科系，另外三格每次打開首頁從其他學系隨機挑選。沒設定科系時，沿用 Figma 的資管、統計、心理、經濟四格。
- 43 個學系都有自己的圖示（`app/src/features/buyer/DeptIcons.tsx`）：文學院用書本加字（例如中文系是「中」）、語文類用對話框加該語言的字，其餘用代表物件（法律是天平、新聞是報紙）。
- 磚上的名稱：中文介面用簡稱，英文介面用縮寫。五個字以上的簡稱會縮小字體，保持一行。
- 依課程找書（全部課程）的排序新增「出售狀況：可購買、保留中、已售出」；同一種狀態裡較新的排在前面。

## 2026-12-04：登入語言、聊天像 LINE、大圖、整學年、主畫面圖示

- **登入頁語言**：右上角「中｜EN」切換，不用先登入才能改語言。
- **聯絡賣家不再產生空對話**：按「聯絡賣家」但沒傳訊息就離開，雙方的聊聊都不會出現這段對話；送出第一則訊息後才出現，也才同步給賣家。
- **未讀點像 LINE**：自己傳的訊息不算未讀；自己回覆過，之前對方的訊息也算已讀。示範資料：Alex 有 1 則 Doris 的未讀、Doris 有 1 則 Princess 的未讀。
- **上傳圖片**：原始檔最大 15 MB（手機照片可直接選），在瀏覽器自動縮小並轉成 JPEG（封面 ≤400 KB、章節照片 ≤180 KB），原始檔不上傳。
- **學期多了「整學年」**：搜尋上學期或下學期也會找到整學年的用書紀錄。
- **加到主畫面圖示**：一本書＋回收箭頭（`app/public/icon.svg` 原稿、`apple-touch-icon.png`、`manifest.webmanifest`）。

## 2026-12-04：密碼登入、編輯個人檔案獨立頁面

- **登入**：第一次登入（或忘記密碼）用信箱驗證碼；驗證完到 `/verify/password` 設定密碼（8–72 字，含英文字母和數字），之後用「信箱＋密碼」登入。登入頁上方可切換「密碼｜第一次登入／忘記密碼」；這台裝置用過密碼登入，就預設顯示密碼登入並帶入信箱。
- **編輯個人檔案**：「我的頁面」的「編輯個人檔案」按鈕會開新頁 `/profile/edit`。基本資料（名字、學院、科系）存好回到我的頁面；密碼區只顯示 ••••••••，修改要先輸入原密碼。剛用驗證碼登入的 10 分鐘內可以不輸入原密碼直接重設（忘記密碼）。
- **隱私權說明**：加入密碼（只以雜湊保存）、共用資料存在 Supabase、資料刪除方式。

## 2026-12-05：編輯已刊登的書

- 賣家在自己的書本頁按「編輯」，或在「我的頁面」書卡上按「編輯書本」，進到「編輯已刊登的書」（沿用刊登表單 `/sell/:id/edit`）。
- 按「儲存變更」會先跑跟發布時一樣的完整檢查，通過後直接更新：書維持上架、交易狀態不變、不用再付上架費。存好後回到書本頁，顯示「已更新書本內容」。
- 可以改：價格、封面與章節照片、說明、課程紀錄、各章書況、瑕疵。**書名、作者、版次刊登後不能改**（欄位變灰並說明原因；服務端也會擋），避免付一次上架費就把書整個換成另一本。填錯時請把這本下架，再重新刊登。
- 已售出的書不能改（保留成交時的內容）；別人的書、還沒驗證的帳號都不能改。
- 服務：`catalog.updatePublishedListing(id, input, expectedRevision)`（契約補充，選填）；revision+1，讓別的裝置或分頁的舊版本無法覆蓋。登入政大帳號時會同步到雲端，其他人重新整理就看到新內容。

## 2026-12-05：下架與重新上架

- 「我的頁面」每本已發布的書（含已售出）都有「下架」，按了會先說明後果，再按「確認下架」才生效。
- 下架後：搜尋、書架、首頁都看不到；其他人打開書本頁得到「找不到」；已有的聊天保留（顯示「這本書已無法查看」）。內容、交易狀態都保留。
- 「我的頁面」出現「已下架（n）」分頁，可以「重新上架」：內容不變、不用再付上架費。已下架的書不能編輯（要先重新上架），避免繞過書名鎖定。
- 新狀態 `publicationStatus: 'unlisted'`；服務 `catalog.unlistListing(id)`、`catalog.relistListing(id)`（契約補充，選填）。
- 共用資料：雲端那列變成未發布，RLS 讓別人讀不到；別人的瀏覽器同步時發現讀不到，就在本機也標成下架（`app/cloudSync.ts`）。
