# 政大信箱驗證與課堂示範

## 真實寄信模式

向 4 號私下取得 `VITE_SUPABASE_URL` 和 `VITE_SUPABASE_ANON_KEY`，填入已被 Git 忽略的 `app/.env.local`，再啟動或重啟 Vite。從 `/verify` 使用有權收信的 `@g.nccu.edu.tw` 信箱，輸入 Supabase 寄出的六位碼。驗證成功為 `nccuVerified`，顯示「NCCU email verified · 政大信箱驗證完成」。若沒收到，請檢查垃圾郵件及 [Supabase 專案設定](NCCU_EMAIL_AUTH.md)。

Gmail 應用程式密碼留在 Supabase 後台。請勿將 `.env.local`、Gmail 應用程式密碼或 Supabase secret／service_role key 放入 repo、截圖或群組。真實 SMTP 收件為 **NOT RUN**。

## Mock 模式

缺少任一 Supabase 設定時，App 自動使用 mock。從 `/verify` 輸入虛構的 `demo.student@g.nccu.edu.tw` 和固定示範碼 `123456`，成功為 `demoVerified`，全程不寄信。資料與 challenge 存在瀏覽器本機。

兩種模式預設 5 分鐘有效、60 秒可重寄、每組最多 5 次錯誤。重寄使舊 challenge 作廢。使用者可自行設定顯示名稱。商品、對話及模擬付款資料仍在本機。真實模式下訪客草稿歸屬問題請見 [QA-003](../qa/BUG_LOG.md)。
