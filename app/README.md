# ReBook NCCU app

React 19＋TypeScript＋Vite。4 號維護設定、App／路由、`src/ui/`、`src/styles/`、`src/features/buyer/`。

```sh
cd app
npm install
npm run dev        # http://localhost:5173
npm test           # vitest
npm run build      # typecheck + production build
```

需要 Node 20 以上。

## 目錄

| 路徑 | 主責 |
| --- | --- |
| src/App.tsx、src/main.tsx、src/app/ | 4：路由、服務組合（`app/services.ts` 是唯一替換 stub 的位置） |
| src/ui/、src/styles/ | 4：共用元件、tokens（docs/ux/COMPONENT_API.md） |
| src/features/buyer/ | 4：Home／Search／BookDetail／ConditionGuide |
| src/contracts.ts | **5**（目前為 4 依契約寫的 stub，5 可整檔取代） |
| src/stubs/ | 4：暫代服務與虛構資料（存在 localStorage `rebook.stub4.*`）；5／6 服務合併後刪除 |
| src/prototypes/ | 4：販售、個人頁、訊息、聊天室的**設計原型**（5 號正式頁合併前暫接路由） |
| src/features/seller、chat，src/services/catalog、chat、storage，src/fixtures | 5 |
| src/features/auth、billing，src/services/auth、billing，src/config/fees.ts | 6 |

不要修改他人的 lockfile 區段；需要新套件請在交接中寫明由 4 號加入。
