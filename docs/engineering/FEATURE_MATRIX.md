# 功能矩陣

更新：2026-12-03。依本機工作目錄目前的程式與文件整理。狀態表示實作狀態，不等同跨角色驗收通過。

| 功能 | 實作狀態 | 資料／邏輯來源 | 模擬／限制 |
| --- | --- | --- | --- |
| 共用契約與結果型別 | 完成 | `app/src/contracts.ts` | 前端契約，無伺服器 API |
| 瀏覽器資料儲存 | 完成 | `app/src/services/storage.ts` | localStorage；不可用時退回記憶體；跨分頁無同步 |
| 虛構商品、使用者與對話 fixtures | 完成 | `app/src/fixtures/` | 展示用固定 ID 與虛構資料，不代表政大正式課程 |
| 搜尋、商品詳情資料、草稿、本人刊登 | 完成 | `app/src/services/catalog.ts` | 只在本機保存；頁面不直接寫資料 key |
| 刊登表單、逐章書況／照片、草稿編輯 | 完成 | `app/src/features/seller/ListingFormPage.tsx` | 圖片以 data URL 留在本機；照片大小和瀏覽器儲存容量有限 |
| 預覽與發布欄位檢查 | 完成 | `app/src/features/seller/ListingPreviewPage.tsx`、`app/src/services/listingValidation.ts` | 必須先完成身分驗證才可進上架費流程 |
| 交易狀態控制 | 完成 | `app/src/services/catalog.ts`、個人刊登頁 | available ↔ reserved、兩者可轉 sold；sold 為終態 |
| 對話列表與訊息 | 完成 | `app/src/services/chat.ts`、`app/src/features/chat/` | 同瀏覽器示範，不是跨裝置即時通訊 |
| 上架費報價、訂單與權限核對 | 完成（本機 mock） | `app/src/services/billing.ts`、`app/src/config/fees.ts` | NT$10 是待確認示範費率；沒有連接金流 |
| 模擬付款與發布重試 | 完成（本機 mock） | Billing feature + catalog `publishPaidDraft` | 成功／失敗／取消均為展示情境；付款成功但發布失敗只重試發布 |
| 驗證流程 | 部分完成 | `app/src/app/nccuAuth.ts` 或 `app/src/stubs/authBilling.ts` | 依環境使用 Supabase 政大信箱驗證或示範驗證；路由頁目前仍是設計原型 |
| 付款紀錄 | 完成（本機 mock） | `app/src/features/billing/BillingHistoryPage.tsx` | 只顯示目前身分在本機建立的訂單 |
| 5／6 跨角色手動驗收 | 未執行 | 待 4／6 交叉檢查 | 本次沒有執行測試或真人操作案例 |

## 目前固定展示資料

- 商品與使用者 fixtures 位於 `app/src/fixtures/`；App 展示書架資料另見 `app/src/app/demoShelf.ts`。
- 固定 ID 在 `app/src/fixtures/ids.ts`，測試及展示流程應沿用，不要任意改值。
- 全部名稱、課程、商品、訊息均為虛構展示資料。
