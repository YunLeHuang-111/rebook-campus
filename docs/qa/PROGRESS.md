# 6 號交接

- QA-01 已接上正式驗證路由及雙模式 AuthService。PR #14 已有契約確認。
- QA-02 沿用 PR #16 的四個付款頁及服務，補上已付款草稿和並行結果保護。NT$10 待確認。
- QA-03 本機串接涵蓋驗證、刊登、取消、失敗重試、發布恢復、搜尋、聊天及保留／售出。詳見 [驗收範圍](ACCEPTANCE_CASES.md)。
- 6 號已在 Edge 實際操作 360／390／402 px 的驗證、刊登與付款流程，也已在 jsdom 交叉驗收 #16 原版。 [PR #16 驗收留言](https://github.com/YunLeHuang-111/rebook-campus/pull/16#issuecomment-7367336820)
- 4 號已審 UI（360／390／402／桌面、鍵盤焦點）並修正 QA-003；PR #19（main `f639c92`）加入中英雙語、練習刷卡結帳、未讀訊息、收藏、通知與隱私權說明；已用 Figma 匯出圖逐頁比對（2026-12-03）。乾淨 clone 後 `npm ci`、`npm run build`、`npm run verify` 皆通過。實機手機測試待做。5 號待交叉驗證 #17 的驗證與訂單發布流程。
- 1–3 號的假設、匿名研究、商業與競品資料仍待提供。
- User Testing：已記錄任務 A 的真人實測結果，完成率為單筆核對結果的 100%，耗時 4 分 06 秒、求助 0 次。任務 B/C 的完整紀錄尚未找到，本機與遠端分支亦未提供可核對的耗時、步驟或回饋，不標記為已通過。[成果文件](../research/RESULTS.md)／[缺陷紀錄](BUG_LOG.md)。
- 新增 QA-004：精準搜尋中教師「林虛構」＋課程「經濟學」後，版次下拉缺少第 8 版；建議 P2、待排查、尚未回歸。
- 2026-12-13 UX01–UX07：實作完成，typecheck、113 項 Vitest 測試及 production build 通過。Edge 驗證 360／390／402／1280 CSS px、鍵盤展開／收合、中英文、第 8 版精準搜尋及草稿硬重新整理。`check:services` 有 8 項版次相關自檢失敗（130/138），因此 `npm run verify` 整體未通過。第二輪真人 User Testing **待執行**。詳見 [驗收案例](ACCEPTANCE_CASES.md)、[回歸](REGRESSION.md) 與 [實測結果](../research/RESULTS.md)。
