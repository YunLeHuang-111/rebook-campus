# 課堂模擬驗證

啟動 `app` 後，從 `/verify` 輸入虛構的 `demo.student@g.nccu.edu.tw` 與示範碼 `123456`。未配置 Supabase 時，驗證結果為 `demoVerified`，不寄信。資料與 challenge 存於本機。重寄使舊 challenge 作廢，六位示範碼仍固定。預設 5 分鐘有效，60 秒可重寄，每組最多 5 次錯誤。

`app/src/services/auth.ts` 提供兩種 AuthService。真實模式配置見 [Supabase 說明](NCCU_EMAIL_AUTH.md)。使用者可在驗證後自行設定顯示名稱。商品與對話仍存於本機。
