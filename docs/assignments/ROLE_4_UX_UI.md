# 4 號｜黃允樂｜共用前端與買家體驗

你不只交設計稿，本版也負責可運作的共用 shell、買家前端及書況呈現。先讀 [共同入口](../AI_START_HERE.md)、[平行契約](../PARALLEL_CONTRACT.md)、[風格規範](../FIGMA_STYLE.md) 與 [MVP](../MVP_SCOPE.md)。保留UX/UI主責，5／6各自實作自己的功能頁。

## UX-01／#1：啟動 app 與共用 Figma 元件

1. 檢查既有 design/；記錄現有有效畫面、歷史備份及新增需求於 docs/ux/INVENTORY.md。不要覆寫原Figma外掛或直接重跑產生器而遺失手工互動。
2. 優先提交 app/ React＋TypeScript＋Vite 最小shell、設定及lockfile，暫代各路由；你是設定及App／路由的單一維護者。5、6同時可依契約製作feature，不必等你精修全部畫面。
3. 從既有視覺提取 app/src/styles/tokens.css；依 FIGMA_STYLE 建立共用 ui/，輸出 COMPONENT_API.md。至少 Button／TextField／SelectField／Card／Badge／空白錯誤載入／底部導覽／交易燈號；支持狀態與可用性。
4. App 注入 catalog、chat、auth、billing adapters，組合 callbacks；先用清楚標示的stubs，合併對應服務後替換。不在App重寫付款或聊天邏輯。
5. docs/ux/USER_FLOWS.md 記錄搜尋、驗證返回、刊登→收費→付款→發布→聊天流程；先交小PR，再繼續買家頁。

驗收：乾淨clone可啟動；每條契約路由能到暫代或實際頁；共用元件可由5／6匯入；既有棕色、留白與導覽保留。未實作路由顯示待完成，不做假成功。

## UX-02／#2：精確搜尋老師用書與詳情

擁有 app/src/features/buyer/。實作 HomePage、SearchPage、BookDetailPage，透過catalog port，不直接讀5的儲存key。

- 篩選老師、課程、民國學年度、學期、版次、價格與交易狀態；顯示已選條件、結果數、清除篩選、無結果；支援長中文老師／課名。
- 同一筆CourseUse需符合全部條件。搜尋老師甲的115上學期資料，不得因同本書另一筆老師乙符合年份就誤列精準結果。沒有資料寫未提供，不猜測老師或版次。
- 每張卡呈現書名、版次、價格、老師／課程／學年學期與來源，左側顯示交易燈號；不要把「賣家填報」寫成「老師官方指定」。
- 詳情呈現完整老師用書資料、書況、賣家、章節、售價與交易狀態。自有商品連到管理，sold不開新對話；reserved可以詢問但顯示保留中。
- 聯絡前檢查demoVerified；未驗證導向6的驗證頁，帶站內returnTo，成功後回原商品，再由使用者繼續操作；不要繞過驗證。
- 聯絡使用chat.getOrCreateConversation，導向5的對話；處理錯誤、不存在商品與重複點擊。

交付 docs/ux/SCREEN_SPEC.md、FORM_RULES.md（你主責買家及共用規則，5／6補自身欄位）、可操作頁與檢查結果。驗收重點為老師／年度／版本精準命中、資料不串書、所有結果來源可辨認。

## UX-03／#3：書況指南、左側燈號與全站風格驗收

- ConditionGuidePage說明劃記、習題作答、筆記三個維度，不把有筆記直接判成不值得買。詳情逐章列none／some／heavy、blank／partial／completed與照片／說明。
- 未填章節標未知，chapterDisclosure顯示完整／部分／未揭露；不能把缺資料當全新無筆記。例：第3章劃記、第5章已作答、第8章筆記，可直接找到。
- TradeStatusIndicator放卡片最左邊、書封左側；詳情主區也放左側：綠可購買、黃洽談／保留、紅售出，帶文字／icon。這不是書況評分。
- 與5確認狀態改動同步搜尋、詳情、profile與chat；別自行在UI持久化第二份tradeStatus。
- 用同寬截圖檢查5、6的新頁沿用Figma色票、字體、卡片、表單、按鈕；360／390／402px、桌面、鍵盤及長文字。你審外觀，功能問題交所屬同學。

產出 docs/ux/COMPONENT_API.md、UI_REVIEW.md、DEMO_SCREENS.md、assets/與必要修正。依6實測修版，不編造真人回饋。AI交付須附檔案、操作指令、實際驗證、SHA、待5／6接手項。
