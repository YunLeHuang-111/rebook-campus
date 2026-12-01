# 協作方式

先讀 [AI 共同入口](docs/AI_START_HERE.md)，其中有每人可複製給 AI 的指令及檔案邊界。v2三人都開發各自功能，請同步讀 [平行契約](docs/PARALLEL_CONTRACT.md) 及 [Figma風格](docs/FIGMA_STYLE.md)。4 號為 repo owner 黃允樂；5、6 取得寫入權限後使用協作分支，未取得權限可 fork 後送 PR。公開讀取與 clone 不需要協作者邀請。

1–3 不要求使用 Git；用共用文件交研究及商業資料，由 6 整理可公開摘要。不把參與研究／提案與是否有程式 commit 畫上等號。

1. 每次先認領一張 Issue，補上主責 GitHub 帳號及交付日期。
2. 從 main 建立分支，例如 `codex/ux-01-flows`、`codex/dev-02-buyer-flow`、`codex/qa-01-test-plan`。
3. PR 註明關聯 Issue、改動、驗證方式、截圖及限制。功能與畫面請由另一位同學審查後合併。
4. 6 號追蹤依賴、缺陷與整合；4 號審全站視覺，5 號審共用資料；6 的驗證與付款由 5 交叉測試。Review 完再依實際完成範圍關閉 Issue。

Repository owner 待取得同學帳號後，在 Settings → Collaborators 邀請並給予需要的權限，再於 Issues 設定 Assignee。尚未強制設定分支保護；目前上述為團隊協作約定。

不要提交 `.env`、憑證、學號、真實聯絡資料、原始訪談錄音或未取得同意的測試影像。現有 `design/README.md` 含歷次紀錄，最新專案狀態以根目錄 README 為入口；設計規格變更由 4 號同步更新。
