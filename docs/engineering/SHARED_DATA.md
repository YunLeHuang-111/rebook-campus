# 共用資料（Supabase）

## 為什麼需要

原本書、對話、訊息都存在每個人自己的瀏覽器（localStorage）。所以：

- 別人用真實政大帳號刊登的書，只存在他的手機上，其他人看不到。
- 通知是從書單算出來的，看不到書，自然也不會有「新上架」「收藏的書已售出」通知。
- 傳給真人賣家的訊息，對方也收不到。

## 怎麼運作

- `app/src/app/cloudSync.ts`（4 號，App 組合層）在讀取前先把雲端資料合併進本機，寫入成功後把自己的資料推上去。
- 5 號 catalog／chat 的規則與介面完全沒改；本機儲存變成「快取」。
- 只有登入政大帳號（Supabase session、信箱 `@g.nccu.edu.tw`）時才同步。示範帳號的資料只留在本機。
- 這次修正前就刊登、只存在本機的書：賣家用新版打開網站時會自動補傳。
- 對話要等買家送出第一則訊息才上傳；只按「聯絡賣家」的空對話只留在買家本機。
- 更新頻率：讀取時最多每 4 秒同步一次；聊天頁每 5 秒、通知每 30 秒會自動讀取。

## 一次性設定（專案負責人）

1. 打開 Supabase Dashboard → 這個專案 → **SQL Editor** → **New query**。
2. 貼上 `supabase/shared-data.sql` 全部內容 → **Run**。看到 `Success. No rows returned` 就好。
3. 到 **Table Editor** 應該看到 `rebook_listings`、`rebook_conversations`、`rebook_messages` 三張表，旁邊顯示 RLS enabled。

不需要新的金鑰，Vercel 環境變數也不用改；仍只用公開的 anon key。不要把 service_role key 放進前端或 repo。

## 密碼登入（2026-12-04）

- 第一次登入用信箱驗證碼，之後用 Supabase 的 Email＋Password 登入（`services/nccuAuth.ts`）。設定密碼時在 `user_metadata.has_password` 記錄「已設定」，密碼本身由 Supabase 以雜湊保存。
- Supabase 預設就開著 Email provider 的密碼登入，不用改設定。若 Dashboard → Authentication → Providers → Email 裡關掉了密碼，設定密碼會失敗。
- 若開啟「Secure password change」，登入超過 24 小時改密碼會被要求重新驗證；畫面會提示用驗證碼重新登入再改。
- 改密碼前，前端先用原密碼呼叫 `signInWithPassword` 確認（Supabase 本身不要求原密碼）。

## 權限（Row Level Security）

| 資料 | 誰看得到 | 誰能寫 |
|---|---|---|
| 書 | 已發布：所有登入的政大帳號；草稿：只有賣家本人 | 只有賣家本人（新增、修改） |
| 對話 | 買賣雙方 | 買家開對話；書必須已發布、不能是自己的 |
| 訊息 | 對話雙方 | 只能用自己的名義送出，1–2000 字 |

未登入（anon）完全不能存取。沒有刪除功能。

## 誠實限制

- 上架費是課堂模擬付款，伺服器不驗證付款；懂技術的人可以繞過付款直接寫入「已發布」。正式上線要改成伺服器端確認付款。
- 交易狀態等商業規則（例如已售出不能改回）在前端檢查；資料庫只確保「只能改自己的書」。
- 顯示名稱在刊登或開對話時寫入，之後改名不會更新舊資料。
- 每張表最多讀 2000 筆，課堂規模足夠。

## 測試

- 單元測試：`app/src/app/cloudSync.test.ts`（兩個瀏覽器共用假雲端：看到別人的書、狀態同步、聊天往返、未登入不連線、擋掉偽造資料）。
- 實測：兩個人各用自己的政大信箱登入正式網址。A 刊登一本書，B 在搜尋與通知看得到；B 傳訊息，A 的聊聊出現未讀。
