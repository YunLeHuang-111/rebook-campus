# 上架費模擬流程

狀態：本機 mock 流程已接入 App；不是金流串接，也不會收取真實款項。示範費率集中在 `app/src/config/fees.ts`，目前為 NT$10，標示「金額待確認」。

## 頁面流程

1. 刊登預覽呼叫 catalog `submitForPayment`，資料驗證通過後草稿變成 `pendingPayment`。
2. `/seller/fees?draftId=…` 讀取本人草稿與 FeeQuote。金額由 config 設定，不接受頁面傳入任意金額。
3. `/checkout/:orderId` 顯示訂單、練習刷卡表單（持卡人、卡號、到期日、安全碼、帳單地址）與「取消付款」。測試卡決定結果：成功或被拒；取消付款另有按鈕。練習刷卡表單（4 號，2026-12-03）：只接受測試卡號 4242 4242 4242 4242（成功）與 4000 0000 0000 0002（被拒），其他號碼一律擋下；卡號、到期日、安全碼與帳單地址只留在頁面記憶體，不儲存、不送出、關閉自動填入，也不會扣款。 規則在 `src/features/billing/mockCard.ts`。
4. 成功時 billing 將訂單記為 `succeeded`，接著呼叫 catalog `publishPaidDraft`。
5. `/payment/:orderId/result` 顯示付款／發布結果。已付款但發布失敗時可重試發布，不會再建立付款。
6. `/billing` 只列目前身分的訂單；失敗／取消訂單可回費用頁建立新訂單。

## 資料與限制

- 訂單保存在 `rebook:v1:billing:orders`，透過 storage adapter；只允許訂單本人讀取與操作。
- 建單時檢查已驗證身分、草稿所有權、`pendingPayment` 狀態、欄位驗證與 revision。
- 同一草稿版本的待付款／處理中／成功訂單會重用；失敗或取消後可另建訂單。
- 模擬付款時再次比對草稿 revision，防止舊版本付款；已成功訂單不能被失敗或取消覆蓋。
- `getPaidEntitlement` 只在本人、草稿 ID、revision、成功訂單都相符時回傳 paid。
- 所有資料在瀏覽器本機，使用者可自行修改；前端檢查不是正式安全或付款系統。

## 本機操作

1. 使用已驗證示範身分。
2. 建立有效刊登資料並從預覽進入上架費頁。
3. 在 checkout 選成功／失敗／取消，觀察付款結果與刊登狀態。
4. 成功但發布失敗時，在付款結果頁選「Retry publication」；只重試 catalog 發布。
5. 從個人頁進 Billing history 檢查目前身分的訂單。

本文件描述已實作流程，沒有宣稱案例已完成執行；跨頁面測試仍待執行。
