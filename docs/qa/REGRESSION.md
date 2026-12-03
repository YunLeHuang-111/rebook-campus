# 回歸

- QA-001。驗證碼頁重掛載後仍可完成示範驗證，回到原草稿預覽。
- QA-002。並行建單傳回相同 ID，過時版本拒付，成功後的失敗請求保留成功，發布重試不再付款。跨分頁同步待走查。
- QA-003。真實模式：未驗證（Wayne）進 `/sell` → 「Sign in to sell」→ `/verify?returnTo=%2Fsell`；直接呼叫 `saveDraft` 回 UNVERIFIED；示範已驗證（Doris）可照常刊登（瀏覽器＋sellGate.test.tsx）。真實收件後返回 `/sell` 待用政大信箱走一次。
