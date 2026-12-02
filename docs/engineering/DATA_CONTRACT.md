# 資料契約實作說明（5 號）

對應 [平行契約 v2](../PARALLEL_CONTRACT.md)。程式以 `app/src/contracts.ts` 為準；本文說明檔案位置、使用方式，以及與契約文字不同、需要 4／6 確認的補充。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| app/src/contracts.ts | 全部共用型別、`Result`／`ok`／`err`、錯誤碼、Services ports、服務建構子 callbacks、頁面 props、`paths` 路徑產生器、發布欄位上限 `LISTING_LIMITS` |
| app/src/services/storage.ts | `createStorage(namespace)`：key 格式 `rebook:v1:<namespace>:<key>`；`seedIfMissing` 不覆寫既有資料；`resetNamespace` 只清自己的範圍；讀到毀損 JSON 回 `STORAGE_ERROR`；無 localStorage 時退回記憶體並以 `isPersistent=false` 告知 |
| app/src/services/listingValidation.ts | `validateForPublish`：付款前（6 的 quote／createOrder）與發布時共用同一份檢查；回傳逐欄位 `fields` 供表單標示 |
| app/src/fixtures/ | 固定 ID 的虛構示範資料：`FIXTURE_IDS`、`getDemoUsers/Listings/Conversations/Messages()`（回傳深拷貝） |

namespace 已登記：`catalog`、`chat`（5）、`auth`、`billing`（6）、`ui`（4）。各 feature 只用自己的 namespace，不直接碰 localStorage。

## 契約補充（請 4／6 核對）

| 項目 | 補充內容 | 原因 |
| --- | --- | --- |
| `AppError.fields?` | VALIDATION_ERROR 時附 `{field, message}[]`，field 用點路徑如 `courseUses.0.teacherName` | 表單需逐欄顯示錯誤 |
| `Listing.priceTwd` | `number \| null`，草稿未填為 null；published 保證正整數 | 草稿可不完整 |
| `Listing.coverUrl` | `string \| null`，null 用共用 placeholder（4 提供） | 區分「沒封面」與空字串 |
| `Listing.noKnownDefects` | 新欄位；發布時需「勾無已知瑕疵且 defects 空」或「未勾且至少一項」 | 契約要求明確選無瑕疵，`string[]` 空陣列無法區分沒填 |
| `BillingService.listOwnOrders` | 回 `FeeOrder[]` | 契約表寫 `FeeOrder`，依語意應為陣列 |
| `BillingDeps.publishPaidDraft` | billing 建構子多收此 callback | 契約要求 6 付款成功後呼叫 5 的 publishPaidDraft |
| `ChatDeps` | chat 建構子收 `getCurrentUser`、`getListing` | 聊天需查商品賣家與交易狀態 |
| `DraftInput` | 不含 sellerId／publicationStatus／tradeStatus／revision；CourseUse 的 edition 與 sourceType 由服務帶入 | 頁面不能自行寫狀態或混版次 |
| `paths.editDraft` | 提議路由 `/sell/:draftId/edit` 續編草稿 | 契約只有 `/sell`，需 4 加進路由表 |
| `paths.sellerFees(draftId)` | `/seller/fees?draftId=` | 預覽頁導向 6 的上架費頁需帶 draftId |
| `LISTING_LIMITS` 暫定值 | sourceNote 200 字、瑕疵最多 20 項、每項 200 字 | 契約未定 |
| 長度計算 | 以 code point 計（中文、emoji 各 1 字） | 一致的字數上限 |

## 示範資料

全部虛構（老師「王示範」「陳範例」、書名含「示範教材」、email 用 example.com），`sourceType` 一律 `demo`，不能宣稱為政大真實課程。

| ID | 用途 |
| --- | --- |
| user-demo-buyer／seller-a／seller-b | 示範驗證完成 |
| user-demo-unverified | 未驗證，測守門行為 |
| listing-demo-acc14-a | 可購買、逐章完整揭露；第3章大量劃記、第5章已作答、第8章大量筆記；王示範 114 上＋陳範例 115 上 |
| listing-demo-acc14-b | 同書同版不同賣家、保留中、部分揭露 |
| listing-demo-acc13-b | 舊版、已售出、未揭露 |
| listing-demo-micro5-a | 另一門課、115 下、部分揭露 |
| listing-demo-draft-a | 未完成草稿（不能進付款） |
| listing-demo-pending-b | 待付款，不出現在公開搜尋 |
| conv-demo-buyer-acc14-b／acc13-b | 保留中洽談、售出後售後詢問 |

搜尋陷阱：查「王示範＋115」不得命中 acc14-a，因為王示範那筆是 114、115 那筆是陳範例。

## 已做的檢查

- `tsc --strict --noUnusedLocals --noUnusedParameters` 對 app/src 全部檔案通過（暫存環境，未加入 repo 設定，因 package／tsconfig 由 4 維護）。
- 自檢 47 項通過：ID 唯一、示範資料覆蓋需求、已發布／待付款資料通過發布驗證、草稿不通過、驗證規則個案、交易狀態轉換、storage 不覆寫／毀損回報／重設不影響其他 namespace。

## 尚未完成

catalog.ts、chat.ts、刊登與聊天頁面在後續 PR；4 的 shell 合併後再接實際路由並在瀏覽器驗證。
