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

上架費頁面是本機模擬流程與待確認 NT$10 示範費率，沒有串接金流；流程與限制見 [BILLING_DEMO.md](../docs/engineering/BILLING_DEMO.md)。

## 目錄

| 路徑 | 主責 |
| --- | --- |
| src/App.tsx、src/main.tsx、src/app/ | 4：路由、服務組合（catalog／chat 用 5 號服務；billing 用本機 mock；auth 依環境設定切換）；`app/demoShelf.ts` 依科系示範書；`app/RequireSignIn.tsx` 真實模式刊登前要登入 |
| src/ui/、src/styles/ | 4：共用元件、tokens（docs/ux/COMPONENT_API.md）；`styles/pages.css` 為 5、6 號頁面共用版面 |
| src/features/buyer/ | 4：Home／Search／BookDetail／ConditionGuide |
| src/contracts.ts | **5**（已確認選填 `CourseUse.department`，支援科系陳列與篩選；不影響精準搜尋條件） |
| src/features/auth、src/services/auth、nccuAuth、mockAuth、authRules | 6：政大信箱驗證（真實／課堂模擬兩種模式） |
| src/features/seller、chat，src/services/catalog、chat、storage，src/fixtures | 5：刊登、個人刊登管理、聊天室 |
| src/features/billing、src/services/billing、src/config/fees.ts | 6：本機模擬上架費流程，金額 NT$10 為待確認示範值；無真實收款 |

不要修改他人的 lockfile 區段；需要新套件請在交接中寫明由 4 號加入。
