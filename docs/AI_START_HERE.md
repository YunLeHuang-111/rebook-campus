# 給同學與各自 AI 的共同入口

Repo：<https://github.com/YunLeHuang-111/rebook-campus>。本 repo 公開可讀；公開不代表任何人都能直接 push。

## 同學開始方式

```sh
git clone https://github.com/YunLeHuang-111/rebook-campus.git
cd rebook-campus
```

用自己的 AI 開啟整個 `rebook-campus` 資料夾，貼上下列對應句子。若 AI 沒有讀取本機資料夾的能力，提供共同入口、自己的任務書、MVP_SCOPE.md 及相關檔案；不要只給 repo 網址並假定 AI 已讀過。

| 同學 | 直接貼給自己的 AI |
| --- | --- |
| 4 黃允樂 | 我是ReBook NCCU的4號。請讀 docs/AI_START_HERE.md、docs/PARALLEL_CONTRACT.md、docs/FIGMA_STYLE.md、docs/assignments/ROLE_4_UX_UI.md，依v2任務實作共用shell／元件、買家老師用書搜尋、詳情、書況指南及左側交易燈號。前端沿用既有Figma，不重設計；只做自己的模組並與5／6依契約交接。 |
| 5 | 我是ReBook NCCU的5號。請讀 docs/AI_START_HERE.md、docs/PARALLEL_CONTRACT.md、docs/FIGMA_STYLE.md、docs/assignments/ROLE_5_PROTOTYPE.md，依v2任務實作contracts／catalog、老師年度章節刊登、聊天室及付款後發布。先交types／fixtures小PR；用共用UI，不代做4或6的頁面。 |
| 6 | 我是ReBook NCCU的6號。請讀 docs/AI_START_HERE.md、docs/PARALLEL_CONTRACT.md、docs/FIGMA_STYLE.md、docs/assignments/ROLE_6_TESTING.md，依v2任務實作身分驗證、上架費與付款全部mock頁／服務，並統整跨模組測試。不能真實扣款或偽稱正式驗證，真人研究不能編造。 |

## 本版需求與共同規則

1. 先讀README、CONTRIBUTING、[MVP_SCOPE](MVP_SCOPE.md)、[TEAM_PLAN](TEAM_PLAN.md)、[平行契約](PARALLEL_CONTRACT.md)、[Figma風格](FIGMA_STYLE.md)及自己的任務書。v2取代舊版：4與6也要寫功能，不再把app全丟給5。
2. 使用者已確認：左側紅黃綠是交易狀態（available／reserved／sold），不是書況；驗證及付款要完整可操作mock，不寄真信、不扣真款。書況另有章節劃記／習題／筆記資料。
3. React＋TypeScript＋Vite＋本機持久化；5維護共用types，4維護shell／設定與共用UI，6維護auth／billing。先按契約獨立feature＋stub製作；第一批小PR對齊，不各建不同app或互搶lockfile。
4. 先看Git狀態，不覆蓋未提交改動；乾淨main先pull，再建codex/ux-*、codex/dev-*或codex/qa-*分支。PR附Issue、檔案、實測、SHA及交接，另一位同學審查；沒有push權限先fork。
5. 所有新增頁沿用既有Figma視覺；基準取自design/本地來源，不假定遠端檔已更新。未有Figma存取可先做app與規格，不能聲稱已同步Figma。
6. 商品老師用書與年份未知時明列，不捏造教師背書；費率未確認，示範值集中設定並標註。真實付款、正式驗證、物流及買家購書付款不在本次範圍。
7. 每人負責自己的功能與自測，6統整並安排交叉驗收，不獨攬全部測試／修正。文件完成不等功能完成，AI測試不等真人研究。
8. 不提交憑證、學號、真實聯絡資料、原始訪談或未同意影像。模擬付款只有練習刷卡表單：只接受測試卡號，卡片資料不儲存、不送出，不可改成收真卡。公開repo要確保測試資料虛構。

## 模組位置

| 同學 | 程式與文件 |
| --- | --- |
| 4 | app設定、App／路由、src/ui/、styles/、features/buyer/；design/、docs/ux/ |
| 5 | src/contracts.ts、services/storage.ts／catalog.ts／chat.ts、fixtures/、features/seller/／chat/；docs/engineering/ |
| 6 | services/auth.ts／billing.ts、features/auth/／billing/、config/fees.ts；docs/qa/、research/、presentation/及自己的技術說明 |

所有路徑、exports、服務、型別、金額／狀態／版本規則在平行契約。以上app路徑是待產出規格，目前不代表已存在；先檢查實際檔案再做。

## 共同交接格式

每次交接使用下列欄位：

```text
角色／Issue：
分支／PR／commit SHA：
這次交付：
檔案或設計連結：
如何開啟／操作：
實際驗證及環境：
尚未完成／已知限制：
假設與待確認項目：
下一位接手角色與所需行動：
```

畫面與路由以 [平行契約](PARALLEL_CONTRACT.md) 為準。舊S01–S09不足以涵蓋驗證／費用／付款頁，不再作唯一畫面清單。

## 1、2、3 號不用寫程式或使用 Git

依提供的職責表，1–3 的重點是研究與提案，不是程式提交；附件沒有指定每人都要使用 Git。以下為本團隊協作安排，完整課程要求仍以教師公布內容為準。

| 角色 | 不用 Git 也要交付的內容 | 交給誰／何時 |
| --- | --- | --- |
| 1：問題定義 | 問題陳述、對象與情境、原因與症狀區分、證據來源、原始商業假設、成功指標與待驗證事項 | M1 前給 4、5 定範圍；M4 與 6 對照修正假設 |
| 2：使用者研究 | 訪談題綱、匿名紀錄與觀察、研究方法與樣本限制、人物誌／旅程、需求排序；協助招募及回饋解讀 | M1 給 4；M3 與 6 合作測試；M4 給匿名證據摘要 |
| 3：價值與商業 | 利害關係人、各方價值、上架費定價與付費假設、商業模式／Lean Canvas、可行性、競品與替代做法比較及來源、關鍵風險 | M1 給 4、5 商業限制；M4 交 6 整合 |

可用 Google Docs／Slides、Word、PDF 或共用資料夾交件。每份寫角色、日期、版本、來源及待確認事項；6 將可公開的摘要整理進 repo，原始訪談與個資留在受控共用資料夾。沒有來源或未實際取得的資料留待補，不用 AI 編造。

1–3 可以選擇加入 GitHub 看 Issue、留言或提交文件，但不是此分工的必要條件。4–6 有 push 需求才需 collaborator 權限；公開 clone 不需要邀請。
