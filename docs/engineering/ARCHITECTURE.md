# 架構說明（5 號模組）

說明 5 號負責的資料層與服務如何組成、如何與 4 的 shell 及 6 的 auth／billing 接起來。型別細節見 [DATA_CONTRACT.md](DATA_CONTRACT.md)，分工依 [平行契約](../PARALLEL_CONTRACT.md)。

目前狀態：服務層與示範資料已完成並通過自檢；頁面尚未實作，等 4 的 shell 與共用元件。

## 分層

```text
頁面（features/*）        只透過 props 拿 services 與 navigate，不 import App 或其他 feature 內部
   │
服務 ports（contracts.ts）  CatalogService、ChatService、AuthService、BillingService；全部回 Promise<Result<T>>
   │
服務實作（services/*）      catalog.ts、chat.ts（5）；auth.ts、billing.ts（6）
   │
storage.ts                每個服務一個 namespace：rebook:v1:<namespace>:<key>
   │
localStorage（無法使用時退回記憶體，isPersistent=false）
```

- 頁面不直接讀寫 localStorage，也不直接呼叫別人的服務實作，只用 `PageDeps.services`。
- 身分一律由服務透過 `getCurrentUser` 取得，不信任頁面傳入的 sellerId／buyerId。
- 錯誤以 `Result` 回傳，不丟例外；頁面負責 loading／error／empty 三種狀態，不吞錯誤。

## 檔案

| 檔案 | 責任 |
| --- | --- |
| app/src/contracts.ts | 唯一的共用型別來源；新增欄位向後相容，移除／改名需三人確認 |
| app/src/services/storage.ts | namespace 隔離、首次寫入不覆寫、重設、毀損偵測 |
| app/src/services/listingValidation.ts | 發布驗證；catalog 的 submitForPayment／publishPaidDraft 與 6 的付款前檢查共用 |
| app/src/services/catalog.ts | 搜尋、草稿、交易狀態、送付款、付款後發布 |
| app/src/services/chat.ts | 對話建立守門、訊息、對話列表摘要 |
| app/src/fixtures/ | 固定 ID 的虛構示範資料 |
| app/checks/ | 自檢腳本（見 [SETUP.md](SETUP.md)） |

## 在 App 組合服務（4 號實作）

catalog 與 billing 互相需要對方的資料，用 callbacks 在 App 接起來，避免互相 import。以下是 5 號建議的接法；auth／billing 的建構子名稱以 6 號實際提供為準。

```ts
import type { Services } from './contracts';
import { createCatalogService } from './services/catalog';
import { createChatService } from './services/chat';
// 6 號提供：
import { createAuthService } from './services/auth';
import { createBillingService } from './services/billing';

const auth = createAuthService();

// billing 需要 catalog、catalog 也需要 billing：先宣告再用箭頭函式延後取用
let billing: Services['billing'];
const catalog = createCatalogService({
  getCurrentUser: auth.getCurrentUser,
  getPaidEntitlement: (draftId, orderId, revision) => billing.getPaidEntitlement(draftId, orderId, revision),
});
billing = createBillingService({
  getCurrentUser: auth.getCurrentUser,
  getDraft: catalog.getListing,
  publishPaidDraft: catalog.publishPaidDraft,
});
const chat = createChatService({
  getCurrentUser: auth.getCurrentUser,
  getListing: catalog.getListing,
});

export const services: Services = { catalog, chat, auth, billing };
```

服務方法不依賴 `this`，可以直接當 callback 傳遞。

## 刊登與發布狀態

```text
              saveDraft（內容有變：revision+1）
             ┌──────────────┐
             ▼              │
 （新建）─▶ draft ──submitForPayment──▶ pendingPayment ──publishPaidDraft──▶ published
             ▲                              │
             └──── saveDraft（revision+1）───┘
```

- `submitForPayment`：需本人、demoVerified、revision 相符，且通過發布驗證；不改 revision。
- 待付款時再編輯會回到 draft 並 revision+1。訂單綁定 revision，舊訂單不能發布新版本。
- `publishPaidDraft`：向 billing 的 `getPaidEntitlement(draftId, orderId, revision)` 確認已付款才發布。同一筆訂單重複呼叫回傳原結果；其他訂單回 CONFLICT；確認付款期間被修改也回 CONFLICT。
- 先寫發布紀錄（publications）再改狀態，狀態寫入失敗時可用同一筆訂單重試發布，不需重新付款。
- 已發布商品目前不能修改內容（改後是否需重新付費尚未定義）。
- 搜尋只回傳 published。

## 交易狀態（紅黃綠燈）

```text
available（綠）◀──▶ reserved（黃）
      │                  │
      └──────▶ sold（紅，終態）◀──┘
```

- 只有賣家本人、只限 published 商品；不改 revision。
- 開聊天不會自動變黃，只有賣家明確設定。
- 狀態只存在 catalog 一處；搜尋、詳情、我的刊登、對話摘要都即時讀 catalog，不另存副本。

## 主要流程

### 賣家上架（5 ⇄ 6）

1. 刊登頁 `catalog.saveDraft`（可不完整）。
2. 預覽頁顯示完整資料與驗證錯誤；確認後 `catalog.submitForPayment(draftId, revision)`。
   - UNVERIFIED → `paths.verify(returnTo)`，驗證後回預覽頁。
3. 導向 `paths.sellerFees(draftId)`（6 的頁面）；6 以 `getDraft` 讀草稿、報價、建訂單、模擬付款。
4. 付款成功後 6 呼叫 `catalog.publishPaidDraft(draftId, orderId)`。
   - 成功 → `paths.listingSuccess(listingId)`；listingId 與 draftId 相同。
   - 失敗但已付款 → 6 顯示「已付款、發布待重試」，只重試發布。

### 買家聯絡賣家（4 ⇄ 5 ⇄ 6）

1. 詳情頁（4）按「聯絡賣家」→ `chat.getOrCreateConversation(listingId)`。
2. UNVERIFIED → `paths.verify(returnTo)`；FORBIDDEN（自己的書）、CONFLICT（已售出）顯示對應訊息。
3. 成功 → `paths.chat(conversationId)`（5 的 ChatPage）。

## 示範資料的初始化與重設

- 每個服務第一次讀取時，用 `seedIfMissing` 把示範資料寫進自己的 namespace；之後不覆寫使用者的資料。
- `catalog.resetDemoData()`、`chat.resetDemoData()` 只清自己的 namespace 再重新寫入。全站「重設示範資料」按鈕由 4 決定放哪，需分別呼叫各服務（含 6 的服務）。

## 限制

- 所有資料只存在本機瀏覽器，使用者可自行修改；這些檢查不是正式的安全機制。
- 同一瀏覽器切換示範身分演示買賣雙方，不是跨裝置即時通訊。
- 多個分頁同時操作時，以最後寫入為準，沒有跨分頁同步。
