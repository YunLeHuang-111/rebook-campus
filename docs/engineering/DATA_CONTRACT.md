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
| `CourseUse.academicYear`／`semester` | 允許 null，草稿未填時使用；published 保證有值 | 草稿中的老師用書可能只填一半 |
| `CourseUse.department`／`CourseUseInput.department` | 選填科系代碼；`saveDraft` trim 並轉小寫後保存非空值，缺值維持未知 | 向後相容地支援學院／科系陳列與篩選，不更動老師用書精準搜尋條件；5 號 2026-12-03 確認 |
| `CatalogOptions.seedListings` | 選填示範商品工廠；未提供時沿用 `getDemoListings` | App 展示需要增補依科系商品，但 5 號自檢與預設 fixtures 保持原樣；5 號 2026-12-03 確認 |
| `CatalogService.submitForPayment(draftId, expectedRevision)` | 新方法：預覽確認後跑完整驗證，草稿轉 pendingPayment，再導向 6 的上架費頁 | 契約沒有指定誰把草稿轉成待付款；發布狀態由 catalog 管理 |
| `Listing.coverUrl` | `string \| null`，null 用共用 placeholder（4 提供） | 區分「沒封面」與空字串 |
| `Listing.noKnownDefects` | 新欄位；發布時需「勾無已知瑕疵且 defects 空」或「未勾且至少一項」 | 契約要求明確選無瑕疵，`string[]` 空陣列無法區分沒填 |
| `BillingService.listOwnOrders` | 回 `FeeOrder[]` | 契約表寫 `FeeOrder`，依語意應為陣列 |
| `BillingDeps.publishPaidDraft` | billing 建構子多收此 callback | 契約要求 6 付款成功後呼叫 5 的 publishPaidDraft |
| `ChatDeps` | chat 建構子收 `getCurrentUser`、`getListing`，以及選填 `getUser(userId)` | 聊天需查商品賣家與交易狀態；列表要顯示對方名稱，auth 尚無查詢他人的方法（6 可考慮提供），未提供時用示範身分清單 |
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

- `tsc --strict --noUnusedLocals --noUnusedParameters` 對 app/src 全部檔案通過。自檢腳本與指令見 [SETUP.md](SETUP.md)（使用 app/checks/ 自己的 tsconfig，不動 4 維護的設定）。
- chat 自檢 37 項通過：建立對話守門（未登入／未驗證／自己的書／待付款／已售出）、保留中可新開、連點不重複、同書不同賣家不混線、送訊長度與空白、非參與者不能讀寫、售後訊息、重整後保留與排序、列表摘要（角色、對方、最後訊息）、交易狀態同步、重設。
- catalog 自檢 54 項通過：搜尋陷阱與各篩選、草稿權限與重整後保留、revision 衝突、交易狀態轉換、待付款不進搜尋、未付款／舊訂單／他人訂單不能發布、冪等發布、付款確認期間被修改、重設與毀損資料。
- 基礎自檢 47 項通過：ID 唯一、示範資料覆蓋需求、已發布／待付款資料通過發布驗證、草稿不通過、驗證規則個案、交易狀態轉換、storage 不覆寫／毀損回報／重設不影響其他 namespace。

## catalog 服務（app/src/services/catalog.ts）

`createCatalogService({ getCurrentUser, getPaidEntitlement })` 回傳 CatalogService，另有 `resetDemoData()` 與 `isPersistent`。首次使用時寫入示範資料，之後不覆寫。

| 方法 | 行為 |
| --- | --- |
| search | 只回 published，依更新時間新到舊。關鍵字比對書名／作者／版次／老師／課名；文字皆經全半形轉換、trim、不分大小寫。老師、課名為包含比對，版次為完全相同；老師／課程／學年／學期／版次必須同時符合同一筆 CourseUse。價格區間錯誤回 VALIDATION_ERROR |
| getListing | published 任何人可讀；草稿／待付款只有本人可讀，其他人一律 NOT_FOUND |
| saveDraft | 需已選身分（未驗證也可存草稿）。只擋格式錯誤（長度、非整數、重複章號），不擋未填。內容沒變不加 revision；有變 revision+1，待付款草稿回到 draft。已發布商品目前不能修改內容（CONFLICT）。CourseUse 的 edition 與 sourceType（sellerReported）由服務帶入 |
| getOwnListings | 本人全部商品（含草稿、待付款） |
| setTradeStatus | 只有本人；只限 published；available↔reserved、→sold，sold 不可再改；不改 revision |
| submitForPayment | 需本人且 demoVerified、revision 相符、通過 validateForPublish |
| publishPaidDraft | 需本人且 demoVerified、狀態 pendingPayment、通過驗證、`getPaidEntitlement(draftId, orderId, revision)` 為 paid。同一 order 重呼回原結果（不再查付款）；其他 order 回 CONFLICT；付款確認期間草稿被改回 CONFLICT |

給 6 的注意事項：待付款草稿被編輯會回到 draft 且 revision+1。若舊 revision 已付款成功但未發布，billing 需偵測並顯示衝突，不能用舊訂單發布新版本，也不能默默再收一次。

## chat 服務（app/src/services/chat.ts）

`createChatService({ getCurrentUser, getListing, getUser? })` 回傳 ChatService，另有 `listConversationSummaries()`、`resetDemoData()`、`isPersistent`。同一瀏覽器切換示範身分演示買賣雙方，不是跨裝置即時通訊。

| 方法 | 行為 |
| --- | --- |
| getOrCreateConversation | 以 listingId＋buyerId＋sellerId 定位。既有對話一律回傳（含已售出後的售後詢問）。新建需 demoVerified（否則 UNVERIFIED）、不能聯絡自己（FORBIDDEN）、商品需已發布、已售出不能新開（CONFLICT）；保留中可以新開。連點不會建立重複對話 |
| listConversations／listConversationSummaries | 目前使用者當買家或賣家的所有對話；摘要含我的角色、對方 ID 與名稱、商品（即時讀 catalog，交易狀態同步）、最後訊息；依最後活動時間新到舊 |
| listMessages | 只有對話雙方可讀，其他人 NOT_FOUND；依時間舊到新 |
| sendMessage | 需 demoVerified、對話雙方；trim 後非空、最多 2000 字（VALIDATION_ERROR 附 `text` 欄位）。已售出商品的既有對話仍可送訊 |

給 4 的注意事項：詳情頁「聯絡賣家」呼叫 getOrCreateConversation，UNVERIFIED 時導向 `paths.verify(returnTo)`，成功後導向 `paths.chat(id)`；按鈕送出期間請停用以防連點（服務端也會去重）。

## 尚未完成

刊登與聊天頁面在後續 PR；4 的 shell 合併後再接實際路由並在瀏覽器驗證。
