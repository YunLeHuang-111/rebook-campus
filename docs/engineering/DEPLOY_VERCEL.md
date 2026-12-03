# 部署到 Vercel（4 號，2026-12-03）

網站是純前端（Vite 靜態檔），放在 `app/`。設定檔：`app/vercel.json`（所有網址都回 `index.html`，讓 `/books/...` 重新整理不會 404；另加基本安全標頭）。

## 第一次設定（在 Vercel 網站操作）

1. 用 GitHub 帳號登入 <https://vercel.com>，**Add New → Project**，選 `rebook-campus` repo → Import。
2. **Root Directory** 選 `app`（重要）。Framework 會自動認成 Vite，其他設定沿用 `vercel.json`。
3. 展開 **Environment Variables**，照 `app/.env.example` 新增四個變數（值從自己的 `app/.env.local` 複製）：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`（只能填 anon／publishable key，**絕對不要填 service_role／secret key**）
   - `VITE_NCCU_EMAIL_DOMAINS` = `g.nccu.edu.tw`
   - `VITE_OTP_TTL_SECONDS` = `300`
   - 不填 Supabase 兩個變數 → 網站跑課堂模擬模式（示範碼 123456，不寄信）。
4. 按 **Deploy**，完成後會得到 `https://<專案名>.vercel.app`。

## Supabase 要同步改的地方

Supabase Dashboard → Authentication → URL Configuration：
- **Site URL** 改成 Vercel 網址。
- **Redirect URLs** 加入 `https://<專案名>.vercel.app/**`。

本專案用 6 位數驗證碼，不靠信中的連結登入；但信件範本裡的網站連結會用 Site URL。

## 之後更新

合併到 `main` 就會自動重新部署；其他分支的 PR 會產生預覽網址。改環境變數後要到 Deployments 按 **Redeploy** 才會生效（Vite 在建置時把變數寫進網頁）。

## 注意

- `VITE_` 開頭的變數會出現在公開的網頁程式碼裡，只能放可公開的值。
- 書籍、聊天、收藏、付款訂單都存在使用者自己的瀏覽器，不同裝置之間不會同步；這是示範版的限制。
- 付款仍是練習刷卡表單，只接受測試卡號，不會收款。
