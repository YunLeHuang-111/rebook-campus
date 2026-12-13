# 需求追蹤

| 主責 | Issue | 案例 | 基底與證據 |
| --- | --- | --- | --- |
| 4 | #1–#3 | T01–T03、T08–T11 | [PR #14](https://github.com/YunLeHuang-111/rebook-campus/pull/14)、[PR #15](https://github.com/YunLeHuang-111/rebook-campus/pull/15)、買家及路由測試 |
| 5 | #4–#6 | T04–T08、T13、T15–T17 | [PR #16](https://github.com/YunLeHuang-111/rebook-campus/pull/16) 基底 `a463e1f38cd3a5dcbcf73981dceee88a5c6fb736`、`app/checks/` |
| 6 | #7 | T09、T12、T13、T18 | `app/src/services/mockAuth.test.ts`、`nccuAuth.test.ts` |
| 6 | #8 | T14–T18 | `app/src/features/billing/flow.test.tsx` |
| 6 | #9 | T01–T18 | [驗收案例](ACCEPTANCE_CASES.md)、[缺陷](BUG_LOG.md)、[回歸](REGRESSION.md) |
| 6／真人 User Testing | QA-004 | Task A／T01 | [實測結果](../research/RESULTS.md)、[缺陷](BUG_LOG.md)、狀態：已確認 1 筆 Task A 成功；Task B/C 缺少實測紀錄，未標記 PASS |

Role 6 PR 的提交 SHA 為本次驗收版本。

## User Testing Improvement Traceability

既有真人 Task A 可核對的觀察只有：受測操作能指出第 3／5／8 章資料，4 分 06 秒完成且未求助；沒有記錄針對摘要、未知狀態或刊登流程的原話。下列 UX01–UX07 是本次需求書指定的改善，不冒稱為受測者逐字回饋。

| 回饋／需求來源 | 改善 | 驗收案例 | 複測狀態 |
| --- | --- | --- | --- |
| Task A：受測者讀取第 3／5／8 章；未留下摘要呈現評論 | UX01 摘要優先、UX02 漸進揭露、UX03 區分未知與已確認無痕跡 | UX01、UX02、UX03 | 自動化與本機瀏覽器檢查完成；真人第二輪待執行 |
| 本次需求書；原始 RESULTS 未記錄刊登步驟或必填星號回饋 | UX04 四步驟、UX05 必填標示 | UX04、UX05 | Vitest/jsdom 自動化完成；真人第二輪待執行 |
| 本次需求書；原始 RESULTS 未記錄草稿遺失回饋 | UX06 自動儲存、進度恢復、帳號隔離與 revision 相容 | UX06-1、UX06-2、UX06-3、UX06-4 | 自動化與 Edge 硬重新整理完成；真人第二輪待執行 |
| 本次需求書；原始 RESULTS 未記錄預覽付款前的可用性回饋 | UX07 完整預覽、返回修改與銜接既有付款發布 | UX07-1、UX07-2、UX07-3 | 自動化與本機瀏覽器檢查完成；真人第二輪待執行 |

本次自動化結果與服務自檢限制見 [ACCEPTANCE_CASES.md](ACCEPTANCE_CASES.md) 及 [REGRESSION.md](REGRESSION.md)。
