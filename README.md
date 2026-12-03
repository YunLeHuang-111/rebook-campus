# ReBook NCCU｜校園二手書交易平台

課程 MVP 核心價值：精確搜尋某老師在某學年學期使用的版本，並提供逐章劃記／習題／筆記的書況指南。商品左側綠＝可購買、黃＝洽談／保留中、紅＝已售出。身分驗證、上架費及付款頁納入完整可操作的模擬流程，不真實寄信或扣款。

## 給同學：clone 後交給自己的 AI

```sh
git clone https://github.com/YunLeHuang-111/rebook-campus.git
cd rebook-campus
```

用 AI 開啟這個資料夾，先讀 [AI 共同入口與可複製指令](docs/AI_START_HERE.md)，再依角色執行：

| 角色 | 任務書 | Issue |
| --- | --- | --- |
| 4：黃允樂，UX/UI | [共用前端、老師搜尋與書況](docs/assignments/ROLE_4_UX_UI.md) | [#1](https://github.com/YunLeHuang-111/rebook-campus/issues/1)、[#2](https://github.com/YunLeHuang-111/rebook-campus/issues/2)、[#3](https://github.com/YunLeHuang-111/rebook-campus/issues/3) |
| 5：原型開發 | [刊登、老師章節資料與聊天室](docs/assignments/ROLE_5_PROTOTYPE.md) | [#4](https://github.com/YunLeHuang-111/rebook-campus/issues/4)、[#5](https://github.com/YunLeHuang-111/rebook-campus/issues/5)、[#6](https://github.com/YunLeHuang-111/rebook-campus/issues/6) |
| 6：測試整合 | [驗證、上架費付款與整合](docs/assignments/ROLE_6_TESTING.md) | [#7](https://github.com/YunLeHuang-111/rebook-campus/issues/7)、[#8](https://github.com/YunLeHuang-111/rebook-campus/issues/8)、[#9](https://github.com/YunLeHuang-111/rebook-campus/issues/9) |

1、2、3 號不必使用 Git 或提交程式；他們以共用文件交付問題、研究與商業成果，由 6 號整合。具體交件內容見 [共同入口](docs/AI_START_HERE.md)。公開 repo 可直接 clone；要直接 push 仍須登入並取得協作者權限，或使用 fork／PR。

## 現況與啟動

app/ 已有 React＋TypeScript＋Vite shell、買家頁、刊登／聊天頁，以及本機模擬上架費流程。目錄與聊天使用瀏覽器本機資料；付款不會連到金流或收取真實款項。驗證頁仍使用示範原型或依環境設定使用政大信箱驗證。啟動方式見 [app/README.md](app/README.md)：

```sh
cd app && npm install && npm run dev
```

舊的設計預覽仍在 design/；在專案根目錄執行：

```sh
python3 -m http.server 8000
```

瀏覽 `http://localhost:8000/design/preview.html`。這是多畫面設計預覽，部分首頁導向依賴原 Figma 檔；正式 MVP 的完成條件請見分工及測試文件。

## 協作入口

- [三人平行開發契約：型別、路由、服務與狀態](docs/PARALLEL_CONTRACT.md)
- [前端沿用 Figma 的共用規範](docs/FIGMA_STYLE.md)

- [4、5、6 號分工、交接與里程碑](docs/TEAM_PLAN.md)
- [MVP 範圍與資料規格草案](docs/MVP_SCOPE.md)
- [測試計畫與回饋紀錄模板](docs/TEST_PLAN.md)
- [Git 協作方式](CONTRIBUTING.md)
- [既有設計資料與歷次紀錄](design/README.md)

## 角色

| 編號 | 主責 | 與本階段的關係 |
| --- | --- | --- |
| 1 | 問題定義 | 提供問題、證據、假設與成功標準 |
| 2 | 使用者研究 | 提供訪談、人物誌與使用者旅程；協助招募測試者 |
| 3 | 價值與利害關係人 | 提供商業模式、可行性與競品分析 |
| 4 | UX/UI 設計 | 共用UI、買家搜尋詳情、書況與全站視覺 |
| 5 | 原型開發 | 資料契約、刊登、聊天室與交易狀態 |
| 6 | 測試與整合 | 身分驗證、上架費付款、測試與提案整合 |

4 號為黃允樂（GitHub：YunLeHuang-111）；5、6 號的 GitHub 帳號待補。Issue 保留角色代號，方便各自 AI 對應工作。

## 資料來源

本次規劃參考使用者提供的角色分工照片、期末作業單頁截圖，以及本地既有設計。截圖列有 app 名稱、business hypothesis、MVP 截圖／連結、功能說明、customer feedback、revised hypothesis、Lean Digital Business Model 與競品分析。這不是完整課程作業說明；本 repo 的功能範圍、時程和驗收門檻為團隊起步建議，並非附件中已指定的要求。

原始照片含姓名與學號，未收入 repo。正式研究與測試紀錄使用匿名編號。
