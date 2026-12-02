# 開發與自檢環境（5 號模組）

## 現況

app 的 package.json、Vite／TypeScript 設定與 App 由 4 號維護，目前尚未合併。5 號的服務層不依賴這些設定，可以先用下列方式檢查。4 的 shell 合併後，啟動方式以 4 的說明為準，本文再補上瀏覽器操作。

## 需要的工具

- Node.js 20 以上（已在 Node 26 實測）
- 網路連線：第一次執行 `npx` 會下載 TypeScript 與 tsx 到本機快取，不會改動 repo 的 package.json

## 取得程式

```sh
git clone https://github.com/YunLeHuang-111/rebook-campus.git
cd rebook-campus
```

5 號的分支依序疊在一起，尚未全部合併到 main 前，要看最新內容請切到最後一個分支：

| 分支 | 內容 |
| --- | --- |
| codex/dev-01-contracts | 共用型別、storage、發布驗證、示範資料 |
| codex/dev-01-catalog | catalog 服務 |
| codex/dev-02-chat | chat 服務 |
| codex/dev-01-docs | 本文件、ARCHITECTURE.md、自檢腳本 |

## 型別檢查

在 repo 根目錄執行：

```sh
npx -y -p typescript@5 tsc -p app/checks/tsconfig.json
```

沒有輸出代表通過。設定為 strict，並檢查未使用的變數與參數。這份 tsconfig 只供自檢用，不是 app 的正式設定。

## 自檢

```sh
npx -y tsx app/checks/run-all.ts
```

預期輸出（數字會隨案例增加而變動）：

```text
[basic] 47 passed, 0 failed
[catalog] 54 passed, 0 failed
[chat] 37 passed, 0 failed
total: 138 passed, 0 failed
```

任何一項失敗會印出 `FAIL [套件] 案例名稱` 與相關資料，並以非零狀態結束。Node 22 以後可能出現 `localStorage is not available` 的警告，可忽略：自檢一律使用記憶體儲存。

| 檔案 | 檢查內容 |
| --- | --- |
| app/checks/basic.check.ts | 示範資料覆蓋需求與 ID 唯一、發布驗證規則、交易狀態轉換、路徑產生、storage 行為 |
| app/checks/catalog.check.ts | 精準搜尋與搜尋陷阱、草稿權限與重整保留、revision 衝突、交易狀態、送付款、付款後發布與冪等 |
| app/checks/chat.check.ts | 建立對話守門、連點不重複、不混線、送訊規則、非參與者、售後訊息、列表摘要、交易狀態同步 |

自檢只驗證服務邏輯，不代表畫面已完成，也不能取代瀏覽器實測與真人測試。4 的 shell 選定測試工具（例如 Vitest）後，可以把這些案例搬過去。

## 在自己的程式裡試用服務

shell 合併前，可以用記憶體儲存和假的身分寫小腳本試用，寫法參考 `app/checks/catalog.check.ts` 開頭的 `makeService`：

```ts
import { ok } from '../src/contracts';
import { createCatalogService } from '../src/services/catalog';
import { createMemoryBackend, createStorage } from '../src/services/storage';

const catalog = createCatalogService(
  {
    getCurrentUser: async () => ok(null), // 換成示範身分即可模擬登入
    getPaidEntitlement: async () => ok({ paid: false }),
  },
  { storage: createStorage('catalog', { backend: createMemoryBackend() }) },
);
```

## 重設本機資料

瀏覽器版完成前，可在開發者工具的 Application → Local Storage 刪除 `rebook:v1:` 開頭的 key。之後 app 會提供「重設示範資料」，呼叫各服務的 `resetDemoData()`，只清除各自的資料。

## 常見問題

- **`npx` 很慢或失敗**：第一次需要下載套件；學校網路若擋 npm，改用手機網路或先 `npm config get registry` 確認來源。
- **Windows PowerShell 顯示 git 輸出為紅字錯誤**：PowerShell 會把 git 寫到 stderr 的一般訊息標成錯誤，看最後一行是否成功即可。
- **型別檢查找不到 `process`**：自檢刻意不用 Node 專屬 API，請勿在 app/src 引入 Node 型別。
