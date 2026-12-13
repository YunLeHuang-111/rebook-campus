# 回歸

- QA-001。驗證碼頁重掛載後仍可完成示範驗證，回到原草稿預覽。
- QA-002。並行建單傳回相同 ID，過時版本拒付，成功後的失敗請求保留成功，發布重試不再付款。跨分頁同步待走查。
- QA-003。真實模式：未驗證（Wayne）進 `/sell` → 「Sign in to sell」→ `/verify?returnTo=%2Fsell`；直接呼叫 `saveDraft` 回 UNVERIFIED；示範已驗證（Doris）可照常刊登（瀏覽器＋sellGate.test.tsx）。真實收件後返回 `/sell` 待用政大信箱走一次。
- QA-004。教師篩選輸入「林虛構」、課程輸入「經濟學」，開啟版次下拉確認第 8 版可選；目前待排查，回歸尚未執行。

## PR #19 後的回歸

基線 `9b2c6bd` 通過 `npm run verify`，包含 67 個 Vitest 測試及 138 項服務檢查。以下自動化使用 Windows／Vitest／jsdom 與虛構資料。

| 項目 | 自動化覆蓋及重現步驟 |
| --- | --- |
| 中英切換 | 我的頁面依次選繁體中文、English，檢查頁面標題、文件語言及登入頁隱私連結。另掃描全站的單引號 `t()` 字面值與共用元件的靜態文字屬性以檢查字典。全頁人工逐句比對為 **NOT RUN**。 |
| 練習刷卡 | 空白送出時七個欄位皆標示無效。以非測試號碼送出，服務未被呼叫。末四碼 0002 被拒、4242 成功。付款後檢查 localStorage 與 sessionStorage 不含輸入的卡號、持卡人或帳單地址。 |
| 未讀訊息 | 開啟 Alex 的訊息頁與未讀對話，再返回訊息頁，確認列表與底部圖示的未讀數清除。 |
| 收藏 | 在商品頁加入收藏，至我的收藏檢查書目並移除，確認書目消失。 |
| 通知 | 收藏示範已售書目，首頁鈴鐺顯示 1，開啟通知頁再回首頁，數字消失。 |
| 隱私權 | 從中英文登入頁的隱私權連結開啟 `/privacy`，檢查中英文頁面內容。 |
| 我的刊登 | 服務回傳已售書目在前，畫面仍把可購買書目排在已售之前。 |
| 同頁底部圖示 | 沿用 `BottomNav.test.tsx`。點同一分頁觸發捲回頂端並聚焦標題。從分頁內的子頁點該圖示會回分頁首頁。 |

## 2026-12-13 User Testing Improvements Regression

| 項目 | 結果 | 實際執行與限制 |
| --- | --- | --- |
| `npm run typecheck` | PASS | TypeScript project build |
| Vitest（`npm run verify`） | PASS | 28 個檔案、113 項測試；含商品詳情、刊登、草稿、驗證、付款與已發布編輯 |
| `npm run build` | PASS（warning） | Vite production build 成功；JS chunk 超過 500 kB 建議值 |
| `npm run check:services` | FAIL（基線不一致） | 130 passed／8 failed；5 筆 fixture 的 `14版` 不符合數字版次 validator；共用 showcase edition 使 `unknown with none ok` 與 `emoji length` 兩項驗證檢查失敗；另精準搜尋 `edition: 14` 未匹配儲存值 `14版`。相關 fixtures、edition validator 與 checks 未由本次修改 |
| `npm run verify` | FAIL（check:services） | typecheck 與 Vitest 通過；整體命令因上述 8 項服務自檢失敗而非 PASS |
| 第 8 版及精準搜尋 | PASS（Edge＋Vitest）／服務自檢 FAIL | Edge 使用林虛構、經濟學、115 學年上學期與第 8 版取得 Doris 商品。此分支以數字欄位輸入版次。舊 services harness 的 `14`／`14版` 搜尋案例仍失敗 |
| 商品詳情與章節書況 | PASS | `condition.test.ts`、`BookDetailPage.test.tsx`；未知、已確認無痕跡與使用痕跡分開 |
| 身分驗證與返回刊登 | PASS（mock） | `flow.test.tsx` 覆蓋驗證返回草稿、未驗證限制及後續流程；真實寄信未測 |
| 付款取消、失敗重試、成功發布 | PASS（mock） | `flow.test.tsx` 覆蓋取消、拒絕、重試及成功後發布 |
| 防止重複付款／刊登 | PASS（自動化） | 既有 billing flow 與 idempotency tests；自動儲存使用同一 draft ID/revision |
| 已發布商品編輯 | PASS | `accountAndEditing.test.tsx`：4/4 |
| 360／390／402／桌面 RWD | PASS（本機瀏覽器走查） | 360／390／402／1280 × 874 CSS px，未見 body 水平溢位；非實機手機測試 |
| 中英切換 | PASS（自動化＋瀏覽器走查） | `i18n.test.ts`：7/7；檢查刊登必填標示與進度字串 |
| 草稿硬重新整理 | PASS（Edge） | 在課程步驟輸入老師姓名後立即硬重新整理，恢復最新值；重新進入 `/sell` 仍回到該草稿與步驟 |

服務自檢失敗已確認位於本次未修改的 fixtures／版次格式與既有 checks；沒有把這些失敗標為 PASS，也未擴大修正範圍。第二輪真人 User Testing **NOT RUN**。

## 給 4 號的隱私權文案核對

練習刷卡的核心聲明和程式一致。表單資料只在頁面 state，付款服務只接收訂單 ID 與模擬結果，訂單與結果存在本機。隱私頁沒有個人聯絡資料。建議同步更正兩種語言的下列句子：

| 現有句子 | 建議替換或補充 |
| --- | --- |
| 「政大 Google 信箱：只用來寄送驗證碼、確認你是政大學生。」 | 「真實登入使用政大 Google 信箱寄送驗證碼，確認你可收取該信箱的郵件，並建立登入工作階段。示範模式在本機驗證，不寄信。」 / “Real sign-in uses your NCCU Google email to send a code, verify access to the mailbox and establish a session. Demo sign-in verifies locally and sends no email.” |
| 「用政大信箱登入時，信箱與顯示名稱由登入服務（Supabase）保存。」 | 保留並補充「瀏覽器也會保存登入工作階段和近期驗證紀錄。示範登入的帳號資訊與驗證紀錄只存在本機。」 / “The browser also keeps the sign-in session and recent verification records. Demo account and verification records stay in this browser.” |
| 付款段落只列卡號、安全碼與帳單地址。 | 補列持卡人及到期日，並說明「只有模擬訂單與結果會保存在瀏覽器。」 / “The form fields, including cardholder name and expiry date, stay on the page. Only the simulated order and its outcome are stored in the browser.” |
| 「首頁的『重設示範資料』可以清除這個瀏覽器裡的示範資料。」 | 「『重設示範資料』會重設書籍、對話與示範身分資料。若要移除收藏、通知、已讀紀錄及模擬訂單，請清除這個網站的瀏覽器資料。」 / “Reset demo data resets books, chats and demo identities. Clear this site’s browser data to remove favorites, notifications, read status and mock orders.” |

> 2026-12-03 4 號已依上表更新 `/privacy` 中英文內容（另因「重設示範資料」移到不公開的 `/demo` 頁，刪除資料段改為「清除這個網站的瀏覽器資料」）。
