# 政大信箱真實驗證（Supabase）設定

更新：2026-12-03（4 號）。讓「驗證」真的寄 6 位數驗證碼到政大 Google 信箱 `@g.nccu.edu.tw`，收到並輸入正確才算通過，畫面顯示「NCCU email verified · 政大信箱驗證完成」。

2026-12-03 起**只收 `@g.nccu.edu.tw`**：實測舊的 `@nccu.edu.tw` 信箱收不到 Supabase 寄的驗證信，所以拿掉。

沒有設定時，App 自動退回原本的課堂模擬（示範碼 123456），所以組員不設定也能照常開發。

## 運作方式

```text
驗證頁 ──beginVerification(email)──▶ 前端檢查政大網域 ──▶ Supabase signInWithOtp
                                                            │ Before User Created hook 再擋一次非政大信箱
                                                            ▼
                                                自訂 SMTP 寄出驗證碼到學生信箱
驗證碼頁 ──verifyCode(code)──▶ Supabase verifyOtp ──成功──▶ verificationStatus = 'nccuVerified'
```

| 檔案 | 內容 |
| --- | --- |
| app/src/app/authConfig.ts | 讀環境變數、決定模式（nccu／mock）、政大網域檢查 |
| app/src/app/nccuAuth.ts | 實作契約 AuthService：寄碼、驗證、重寄冷卻、錯誤次數、改名、切換示範身分 |
| app/src/app/nccuAuth.test.ts | 用假的 Supabase 測試上述規則 |
| app/supabase/nccu_signup_hook.sql | 伺服器端只允許政大信箱註冊 |
| app/supabase/email-otp-template.html | 驗證信內容（顯示 6 位數碼） |
| app/.env.example | 環境變數範本 |

## 設定步驟（專案負責人做一次）

### 1. 建立 Supabase 專案
1. 到 supabase.com 註冊並建立專案（免費方案即可），區域選 Northeast Asia (Tokyo) 或 Singapore。
2. Project Settings → API，記下 **Project URL** 與 **anon／publishable key**。
   - anon key 本來就會出現在前端，可以公開。
   - **service_role／secret key 絕對不要放進前端、.env.local 以外的地方或 repo。**

### 2. 設定自訂 SMTP（必做）
Supabase 內建寄信只會寄給專案團隊成員，且每小時上限 2 封。要寄給其他同學必須接自己的 SMTP：Authentication → Emails → SMTP Settings。

最簡單的做法是用一個專題用的 Gmail：
1. 該 Gmail 開啟兩步驟驗證，到 Google 帳戶 → 安全性 → 應用程式密碼，產生一組 16 碼密碼。
2. SMTP 填：Host `smtp.gmail.com`、Port `587`、User＝該 Gmail 地址、Password＝應用程式密碼、Sender email＝同一個 Gmail、Sender name＝`ReBook NCCU`。
3. 這組密碼只填在 Supabase 後台，**不要寫進 repo 或傳到群組**。

也可以用 Resend、Brevo 等寄信服務；Resend 沒有驗證自己的網域時只能寄給自己，不適合。

### 3. 驗證碼設定
1. Authentication → Providers → Email：
   - Enable Email provider：開。
   - Email OTP Expiration：`300`（秒，要和 `VITE_OTP_TTL_SECONDS` 一致）。
   - Email OTP Length：`6`。
2. Authentication → Emails → Templates：把 **Magic Link** 和 **Confirm signup** 兩個範本都換成 `app/supabase/email-otp-template.html` 的內容（重點是 `{{ .Token }}`）。

### 4. 只允許政大信箱（伺服器端）
1. SQL Editor 貼上 `app/supabase/nccu_signup_hook.sql` 執行。
2. Authentication → Hooks → Before User Created → 選 Postgres → 函式 `public.hook_restrict_signup_to_nccu` → 啟用。
3. 測試：`@g.nccu.edu.tw` 可以；`@nccu.edu.tw`、gmail 等其他信箱應該被拒（就算繞過前端也一樣）。
4. 改過 SQL 的 allowed 之後，要回 SQL Editor 重新執行一次整份 SQL 才會生效（`create or replace` 會覆蓋舊版）。

### 5. 前端設定
```sh
cd app
cp .env.example .env.local
# 編輯 .env.local，填 VITE_SUPABASE_URL 與 VITE_SUPABASE_ANON_KEY
npm run dev
```
重新啟動 `npm run dev` 後，頂端提示會變成「NCCU email sign-in」，驗證頁不再顯示示範碼。

部署時（例如 Vercel／Netlify），在平台的環境變數設定同樣兩個值。

## 規則

| 項目 | 規則 | 在哪裡檢查 |
| --- | --- | --- |
| 信箱網域 | 只收 `@g.nccu.edu.tw`（`VITE_NCCU_EMAIL_DOMAINS` 與 SQL 的 allowed 要一致） | 前端＋Supabase hook |
| 驗證碼 | 6 位數，5 分鐘到期 | Supabase |
| 重寄 | 60 秒後才能重寄；重寄後舊的驗證碼失效 | 前端＋Supabase 寄信頻率限制 |
| 錯誤次數 | 同一組驗證碼錯 5 次要重寄 | 前端（Supabase 另有自己的嘗試限制） |
| 登出 | 個人頁最下方「Sign out」：登出政大帳號與示範身分，不刪商品與聊天 | 前端＋Supabase |
| 編輯個人檔案 | 個人頁「Edit profile」：改名字、科系；信箱不能改 | 前端＋Supabase（名字）／本機（科系） |
| 名字 | 驗證後在個人化頁填，存在 Supabase 帳號的 user_metadata.display_name；不用學號當名字 | Supabase |
| 示範身分 | Wayne／Princess／Doris／Alex 仍可在首頁切換展示；選「(you)」切回自己的政大帳號，也可登出 | 前端 |

## 限制（請如實對外說明）

- Supabase 確實證明「使用者能收到這個政大信箱的信」。但商品、聊天目前仍存在各自的瀏覽器（5 號的 storage），權限檢查在前端，不是完整的伺服器端安全系統；跨裝置看不到彼此的商品。
- Supabase 會保存註冊者的政大 Google 信箱。學號屬個人資料：只用於驗證，不顯示在畫面（名字另外填），不寫進 repo、截圖或測試資料。
- 學校信箱可能把驗證信放進垃圾郵件，驗證頁已提示檢查。
- 付款仍是課堂模擬，不扣真款。

## 對契約與分工的影響（需三人確認）

- `VerificationStatus` 新增 `'nccuVerified'`，並新增 `isVerified()`；5 號的 catalog／chat 守門改用 `isVerified()`（示範驗證與政大驗證都可聊天、送付款）。
- `AuthService.updateDisplayName?`（選填）。
- 驗證屬 6 號：本實作放在 app/src/app/（4 號的組合層），6 號可直接搬到 services/auth.ts 接手，頁面不用改（都走契約 AuthService）。
- MVP_SCOPE 原本寫「不寄真實驗證信」，已在該文件註明此更新。
