# ReBook NCCU app

React 19＋TypeScript＋Vite。4 號維護設定、App／路由、`src/ui/`、`src/styles/`、`src/features/buyer/`。

```sh
cd app
npm install
npm run dev        # http://localhost:5173
npm test           # vitest
npm run build      # typecheck + production build
npm run check:services  # 5 號服務自檢（138 項）
npm run verify     # typecheck + vitest + 5 號自檢
# 政大信箱真實驗證：cp .env.example .env.local 後填 Supabase（見 docs/engineering/NCCU_EMAIL_AUTH.md）；不填＝示範碼 123456
```

需要 Node 20 以上。

## 目錄

| 路徑 | 主責 |
| --- | --- |
| src/App.tsx、src/main.tsx、src/app/ | 4：路由、服務組合（`app/services.ts`：catalog／chat 用 5 號正式服務，auth／billing 暫用 stub）；`app/demoShelf.ts` 依科系示範書 |
| src/ui/、src/styles/ | 4：共用元件、tokens（docs/ux/COMPONENT_API.md） |
| src/features/buyer/ | 4：Home／Search／BookDetail／ConditionGuide |
| src/contracts.ts | **5**（4 號只加了選填 `department`，標「4 號提議」待 5 確認） |
| src/stubs/ | 4：暫代 6 號的 auth／billing（`authBilling.ts`，localStorage `rebook.stub4.*`）；6 號服務合併後刪除 |
| src/prototypes/ | 4：販售、個人頁、訊息、聊天室的**設計原型**（5 號正式頁合併前暫接路由） |
| src/features/seller、chat，src/services/catalog、chat、storage，src/fixtures | 5 |
| src/features/auth、billing，src/services/auth、billing，src/config/fees.ts | 6 |

不要修改他人的 lockfile 區段；需要新套件請在交接中寫明由 4 號加入。
