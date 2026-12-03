# UI 走查紀錄

方法：本機 `npm run dev`，Chrome（puppeteer-core 視窗模擬，非實機）。所有寬度自動偵測 `.app-main` 內是否有元素超出視窗。截圖見 assets/。**未在實機手機測試；未開原 Figma 檔比對。**

## 2026-12-02 · 4 號買家頁（stub 資料）

| 項目 | 360 | 390 | 402 | 1280 | 備註 |
| --- | --- | --- | --- | --- | --- |
| 首頁、搜尋、搜尋無結果 | 無溢出 | 無溢出 | 無溢出 | 無溢出 | 首頁待與原 Figma 比對 |
| 詳情（complete／partial＋reserved／sold／unknown／舊示範） | 無溢出 | 無溢出 | 無溢出 | 無溢出 | 長老師名、長課名換行正常 |
| 書況指南、暫代頁、404 | 無溢出 | 無溢出 | 無溢出 | 無溢出 | |
| 色票 | 品牌棕、杏色卡、淺輸入區、白底沿用 build_design.py | | | | |
| 燈號位置 | 卡片最左、書封左；詳情主區左側；icon＋英文＋中文 | | | | |
| 鍵盤 | Tab 可到返回、搜尋框、篩選、卡片連結；焦點外框可見 | | | | 未做螢幕報讀器實測 |

實測流程（瀏覽器）：搜尋「林虛構＋115＋上」得 2 筆（拼湊陷阱商品不出現）→ 詳情 → 未驗證按鈕導向 `/verify?returnTo=%2Fbooks%2Fstub-econ-8-doris` → 切換示範身分 → 返回原商品 → 聯絡導向 `/messages/stub-conv-1` → 返回後按鈕變為 Continue chat → 從詳情返回搜尋，篩選仍在。Console 無錯誤。

## 與 Figma 的刻意差異（需記錄）

| 差異 | 原因 |
| --- | --- |
| 小字次要文字 `#9A8C80` → `--color-muted-text #74665A`；小字輔色 `#B27C52` → `--color-accent-text #8A5A35` | 原色在白底 3.3:1／3.6:1，杏色卡 2.7:1，未達 WCAG AA 4.5:1。保留原色給圖示與大字 |
| 搜尋頁 Condition 籌碼 → Trade status 籌碼 | v2 書況為逐章三維度，不再是單一等級 |
| 商品頁 Save → Guide | 契約沒有收藏服務，不做假功能 |
| 價格滑桿上限 2,000 表示「不設上限」 | 避免高價書被預設排除 |
| 「Student verified」不顯示在賣家列 | 無法取得賣家驗證狀態；且不得暗示正式 NCCU 驗證 |
| 頂部 stub 橫幅 | 服務未合併前清楚標示示範資料；live 模式自動消失 |

## 2026-12-03 · 5、6 號頁面合併後審查（UX-03）

基底：main `e1c9c40`（PR #16）＋ `codex/role5-billing-flow`（含 6 號 PR #17，原本合併到該分支、沒有進 main）。方法同上：本機 `npm run dev`（真實驗證模式），Chrome（puppeteer-core 視窗模擬），**非實機手機；未開原 Figma 檔比對**。

**版面**：21 條路由（含刊登、聊天、驗證、上架費、checkout、付款結果、付款紀錄）× 360／390／402／1280，整頁都沒有橫向溢出；只有科系頁書架列與聊天室快速回覆列刻意橫向捲動。Console 無錯誤。桌面版為置中的手機寬度欄，各頁一致。

**視覺**：5、6 號頁面沿用共用元件（PageHeader、Card、Button、TextField、SelectField、MockNotice、EmptyState）與 tokens；棕色主按鈕、杏色次按鈕、卡片圓角與 4 號頁一致。

**鍵盤與焦點**：首頁、搜尋、詳情、刊登、個人頁、收件匣、聊天室、上架費、付款紀錄、驗證頁逐一按 Tab：每個停留點都有可見焦點；搜尋結果可用 Tab＋Enter 打開書。

| 修正 | 原因 |
| --- | --- |
| 輸入框、下拉、文字框、驗證碼格的焦點加 1px 外框（共 2px） | 原本只有 1px 邊框變色，鍵盤使用者不易看出位置 |
| 訂單編號改顯示短碼（`#920E94A5`，完整 ID 放滑鼠提示） | 36 字的 UUID 在手機上斷成兩行（checkout、付款結果、付款紀錄） |
| 真實驗證模式下，未驗證身分進入 `/sell` 先顯示「Sign in to sell」 | QA-003：Supabase 帳號是新 ID，未驗證時存的草稿驗證後會找不到 |
| 共用版面樣式 `prototypes/proto.css` 移到 `styles/pages.css` 由 main.tsx 載入；刪除不再使用的原型頁 | 原本靠驗證頁 index 的副作用載入，順序一變刊登／聊天頁就會失去樣式 |

**仍待**：與原 Figma 檔逐頁比對（需專案負責人開 Figma）、實機手機測試、螢幕報讀器實測。

## 2026-12-02（二）· 首頁依 Figma 重做＋5 號頁設計原型

依據：design/figma-2026-12-02/ 截圖（使用者提供）。同樣以 puppeteer 視窗模擬 360／390／402 檢查溢出：只有聊天室快速回覆列（刻意橫向捲動）被偵測到，其他頁無溢出。Console 無錯誤。

實測流程：首頁 ECON 磚 → 4 筆；販售頁空白送出預覽 → 7 項錯誤、已輸入書名保留；補齊後 → 預覽 → Continue to listing fee → `/seller/fees?draftId=…&revision=1`；草稿不出現在搜尋；個人頁 Drafts 可見；Mark reserved 後詳情燈號變黃；聊天送訊 trim、重整後仍在、切換成 Alex 後同訊息在左側。

| 與 Figma 的差異 | 原因 |
| --- | --- |
| 首頁「Popular Textbook」→「Latest Textbooks」 | 沒有熱門度資料 |
| 搜尋 placeholder「…or ISBN」→「…or teacher」 | 資料沒有 ISBN 欄位 |
| 鈴鐺導向訊息列表 | 通知不在 MVP |
| 卡片沒有愛心、詳情 Save → Guide、個人頁沒有 Saved books／My preferences／評分 | 契約沒有收藏、偏好、評分服務 |
| 卡片加左側交易燈號、課程／學年學期／來源列 | MVP 必做 |
| 「NCCU student verified」→「Demo verified · 示範驗證完成」 | MVP 規定 |
| 聊天室沒有約面交卡片、已讀時間 | 契約沒有對應資料 |
| 書封使用 placeholder | fixtures 沒有封面圖；賣家上傳後顯示實際照片 |

## 2026-12-02（三）· 書架頁、政大科系、搜尋頁改版

puppeteer 視窗模擬 360／390／402：書架頁、科系目錄、ECON／MIS／歷史系頁、搜尋、詳情、販售頁皆無溢出（書架橫向列刻意可捲動，不計）。Console 無錯誤。

實測：首頁 ECON 磚 → `/departments/econ`，必修 5 門課各一列；Elective 顯示「No elective books listed yet」；All Courses → 24 本書網格；搜尋頁選商學院後科系剩 8 個，選資管 → 6 本；搜尋頁沒有學年／學期欄位。

| 差異 | 原因 |
| --- | --- |
| Popular Courses ＝刊登數最多的課程 | 沒有瀏覽或銷售資料；頁面明示定義 |
| 書架頁、科系頁 Figma 沒有 | 依同一元件系統延伸（卡片色、圓角、Chip、PageHeader）；待使用者確認或補 Figma |
| 示範老師皆「（虛構）」 | 不把真實教師與虛構書單綁定 |

> 2026-12-02 合併 5 號服務後重測：科系書架、學院搜尋、未驗證→驗證、買家開對話＋送訊、賣家收件匣顯示買家名稱、存草稿→`/sell/:id/edit`→預覽→`submitForPayment`→`/seller/fees`、個人頁草稿顯示「Waiting for listing fee」、賣家改交易燈號同步到詳情、重設示範資料；360／390／402 無橫向溢出、無 console 錯誤。
