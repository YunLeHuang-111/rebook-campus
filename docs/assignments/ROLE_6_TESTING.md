# 6 號｜身分驗證、上架費付款與整合驗收

本版明確包含程式開發，不再只有測試。先讀 [共同入口](../AI_START_HERE.md)、[平行契約](../PARALLEL_CONTRACT.md)、[MVP](../MVP_SCOPE.md) 及 [Figma風格](../FIGMA_STYLE.md)。你擁有auth／billing完整頁與service，依4的共用UI製作；5負責刊登與聊天。

## QA-01／#7：完整模擬身分驗證

1. features/auth/實作VerifyEmailPage、VerifyCodePage、VerifyResultPage與exports；services/auth.ts實作契約方法，持久化目前身分與challenge。
2. 信箱輸入／格式錯誤→模擬寄碼→六碼輸入→驗證成功／錯誤／逾期／重寄。初版暫定5分鐘到期、60秒重寄間隔、5次錯誤限制；集中設定並在畫面說明，不冒稱校方政策。
3. 固定示範碼123456可直接顯示在展示提示，僅限mock；不寄真信、不收學生證／證件、不顯示真實NCCU驗證成功。徽章為「示範驗證完成」。
4. 重寄使舊challenge失效；過期、重寄冷卻及錯誤次數檢查在service，不只disabled按鈕。重整仍保留有效流程；切使用者不誤套身分。
5. 成功返回原商品／刊登／付款的站內路由，原草稿與查詢保留；無returnTo有合理預設。未驗證不得透過service呼叫繞過聊天／付款／發布規則，與5一起串接。
6. 尚無shell時以獨立auth頁／adapter及最小測試先做，避免等待4全部視覺定稿；提交前接上共用元件。

交付docs/engineering/AUTH_DEMO.md及驗證案例；列出所有mock限制。由4查UI、5互測身分與聊天／刊登的守門行為。

## QA-02／#8：上架費說明、付款頁與訂單

擁有features/billing/、services/billing.ts及config/fees.ts。收的是上架費，不是買書付款。

- SellerFeesPage：待上架商品、費用涵蓋內容、示範費率、金額、付款後才公開、返回修改及繼續付款。沒有正式金額，單一設定暫NT$10並標示待確認，不散落硬編碼。
- CheckoutPage：訂單編號、書名、上架費與TWD、模擬服務提示、確認／取消；練習刷卡表單只接受測試卡號（4242…成功、4000…0002 被拒），卡片與帳單地址不儲存、不送出；另有取消付款與 processing 按鈕狀態。
- PaymentResultPage：成功／失敗／取消／待處理／已付待發布重試；BillingHistoryPage：目前賣家的訂單與交易結果，不顯示他人訂單。
- quote取5的草稿，金額由fees算；createOrder驗本人、demoVerified與revision，不信任頁面輸入金額。已有成功／待處理訂單先重用或正確提示，避免連按新增。
- simulatePayment只能把本人的有效訂單轉合法狀態；成功結果不可被失敗重試覆蓋。成功後呼叫5的publishPaidDraft，失敗不發布；發布出錯只重試發布，不能再次付款。
- getPaidEntitlement驗seller、draft、revision、成功訂單及價格版本；重整／返回／同時點擊仍可恢復。待付款草稿改版需明確顯示衝突，不能發錯版或多收費。
- 每頁沿用4的Figma色票／共用元件，補FORM_RULES自己的欄位。記錄這是本機mock，不對外宣稱實際收款。

交付docs/engineering/BILLING_DEMO.md、頁面與資料層檢查。由4查外觀、5交叉測付款→刊登。

## QA-03／#9：跨模組整合、研究與期末展示

此任務與前兩項並行先建立文件，首版齊備才記錄執行結果。

1. docs/qa/ACCEPTANCE_CASES.md、TRACEABILITY.md、PROGRESS.md：案例對應本版T01–T18、三人Issue與PR／SHA。未跑為NOT RUN，不把文件產出當通過。
2. 與4互測搜尋／書況、5互測刊登／聊天；你寫auth／billing的測試由其他同學交叉驗收，避免全部自評。
3. 至少跑未驗證→驗證返回→刊登逐章資訊→上架費→付款失敗重試→成功發布→精準搜尋→看燈號／章節→聊天→保留／售出；測重整與重複點擊、版本衝突。
4. BUG_LOG.md記重現／預期實際／環境／SHA／優先度／主責；依功能分派4／5／6，修完寫REGRESSION.md。
5. 收1–3問題假設、匿名研究、商業與競品資料；不要求他們Git提交。TEST_SCRIPT.md與2共同規劃真人任務，RESULTS.md只寫真正取得的回饋，未測留待執行。
6. presentation/OUTLINE.md、HYPOTHESIS_REVISION.md、DEMO_SCRIPT.md：呈現老師用書精準命中、章節書況與三色狀態，以及驗證／上架費的模擬限制；串起原假設→觀察→修正。
7. RELEASE_CHECKLIST.md記P0／P1、剩餘問題、操作版本、UI比對、排演與截圖／影片備援。需真人資料／Figma存取等輸入時明列，不捏造。

AI交付附每個頁面入口、services、實際跑過的案例、交叉審查者、尚待真人／同學的事項。驗證／付款／整合可以分PR，不等全部完成才交接。
