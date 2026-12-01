# 5 號｜刊登、老師用書資料與聊天室

先讀 [共同入口](../AI_START_HERE.md)、[平行契約](../PARALLEL_CONTRACT.md)、[MVP](../MVP_SCOPE.md) 及 [Figma風格](../FIGMA_STYLE.md)。本版不用獨自寫完整app；4負責shell與買家頁，6負責驗證與收費付款。

## DEV-01／#4：資料契約、刊登與書況輸入

第一個小PR先交 app/src/contracts.ts、services/storage.ts、fixtures/；之後繼續catalog／seller頁。不要改4的package／lockfile／App；需依賴或路由在交接寫明。

1. 把平行契約型別、Result／錯誤、PageDeps、Services落地，避免每人定不同欄位。提供穩定fixture ID及初始化／重設，不覆寫使用者資料。
2. catalog只公開published商品；search一次匹配同一筆CourseUse全部條件。實作getListing、saveDraft、getOwnListings、setTradeStatus、publishPaidDraft及版本衝突。
3. ListingFormPage：書名、作者、版次、書價、封面、描述、老師、課程、民國學年度、學期；學年度與出版年分開；可新增多筆同版次用書紀錄，每筆顯示賣家填報來源。
4. 章節可增刪：章號、章名、劃記程度、習題作答、筆記程度、說明及照片；章號正整數不重複，聲明總章數／完整性；缺章保持未知。其他瑕疵另填，不用交易燈號表示。
5. 草稿儲存、欄位trim／必填／正整數／長度／錯誤文案、發布前預覽；錯誤保留填寫。與4共用元件規則對齊，補docs/ux/FORM_RULES.md自己的欄位。
6. 提供虛構fixtures：兩位老師、兩課、兩學年、不同學期／版本、同書不同賣家、三色交易狀態、部分未揭露書況、已驗證與未驗證測試身分（與6對齊）。

交付 docs/engineering/DATA_CONTRACT.md、ARCHITECTURE.md、SETUP.md及實際測試。驗收：草稿重整保存、章節資料與詳情一致、未知不能變無劃記、精準搜尋不跨兩筆教師用書混合匹配。

## DEV-02／#5：聊天室與交易狀態

擁有features/chat/及services/chat.ts。建立InboxPage、ChatPage、index.ts exports，與4的聯絡入口串接。

- 對話由listingId＋buyerId＋sellerId唯一定位；不同賣家同書不混線，不得聯絡自己。未demoVerified不能新建／送訊，給6的驗證路徑。
- 列表有對方、商品、最後訊息／時間；空狀態可回搜尋。聊天上方商品摘要可回詳情；送訊trim且最多2000字，成功後持久化，失敗保留輸入，防重複點擊。
- 同瀏覽器切示範身分可演示買賣互動；清楚說明不是跨裝置即時通訊。右側代表目前使用者，不能寫死為賣家。
- 賣家管理available↔reserved、available／reserved→sold；sold本次終態。進聊天室不自動變黃。狀態更新同步買家燈號、詳情、profile與對話商品摘要。
- 黃可詢問，紅不開新對話；既有對話保留可讀及售後詢問。狀態控制只給商品本人，服務也驗證目前身分。

驗收：兩個對話切換／重整無串線；買賣角色顯示正確；未驗證、自己的書、售出新洽談規則可重現。記錄真實檢查，不將本機展示稱作正式安全權限。

## DEV-03／#6：上架與付款整合、個人頁及穩定交付

- ListingPreviewPage先檢查資料，再導向6的SellerFeesPage，帶draftId與revision；不自行產生金額或把按上架視為已付款。
- ProfilePage列我的草稿／待付款／已發布與交易狀態；pendingPayment不出現在公開搜尋；可回草稿或付款步驟。
- publishPaidDraft驗本人、demoVerified、6回傳成功entitlement、draftId／revision；冪等發布一次。付款失敗或取消不發布，已付款但發布失敗可只重試發布。
- 待付款編輯revision+1，不能拿舊order發布新草稿；已成功付款但未發布的衝突與6處理，不能默默再收一次。
- ListingSuccessPage顯示真正刊登結果，能回自己的刊登或查看剛上架商品，內容不能錯連舊商品。
- 與4審UI、與6跑整合案例；修自己模組的缺陷，PR標記重現與修正SHA。

交付 FEATURE_MATRIX.md、RELEASE_HANDOFF.md：操作、資料／邏輯、已完成／模擬／未做、實際測試、已知限制及展示固定資料。本人不代寫6的付款頁，必須透過服務介面串接。
