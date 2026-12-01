# 前端必須沿用既有 Figma 風格

本版以 repo 既有 Figma 匯出／預覽作為可取得的視覺依據，不宣稱已讀取遠端最新版 Figma。基準：design/preview.html、design/design-spec.json、design/build_design.py 及 design/ 既有截圖；截圖有歷史內容差異，不能用它推斷最新商品資料。

## 共用規則

- 4 主責提取 tokens 與 app/src/ui/ 元件；5、6 使用共用元件建新頁，不另外套用不同視覺主題。
- 主色 #9B673F、文字 #6D472A、輔色 #B27C52、卡片 #F8E9DA、輸入區 #FFF8F0、次要文字 #9A8C80、分隔線 #E9DDD2、白底 #FFFFFF；取自既有產生器。
- 字體沿用 Inter，無字體時用一致 sans-serif fallback；保留既有英文介面語氣。老師／課程中文可顯示原文，章節與錯誤說明保持一致語言政策，不各頁隨意切語系。
- 維持既有暖棕細線圖示、卡片、淺色輸入區、按鈕層級、留白及 Home／Search／Sell／Chat／Profile 底部導覽。付款與驗證可用專注表單版型，但返回與主按鈕外觀一致。
- 設計基準402×874；檢查360／390／402px與桌面容器。表單／聊天輸入及底部按鈕不可互相遮擋，長老師名／長書名換行。
- 交易紅黃綠只用於商品狀態，小範圍放左側，不能把整頁改為高飽和色。新 semantic tokens 由4集中定義，不改整體品牌棕。
- 文字／背景對比需檢查；若現有 muted 太淡可做最小必要調整並記錄。焦點可見、錯誤有文字、觸控目標44×44px。

## 4 提供的共用元件契約

需有 Button、TextField、SelectField、Card、Badge、EmptyState、ErrorState、LoadingState、BottomNav、TradeStatusIndicator；名稱與 props 在 docs/ux/COMPONENT_API.md 及 app/src/ui/index.ts 同步。表單元件支援 label／error／disabled，Button 支援 loading／disabled。不要讓5、6各抄一份CSS。

首批tokens未合併時，5、6先做自己feature的無品牌結構／行為與共用元件占位import，待小PR合併後接入；必要暫時CSS只放自己feature，交接前換共用tokens，不能以等待4設計為由停下驗證或付款邏輯。

## 視覺驗收

4 建立 docs/ux/UI_REVIEW.md，以相同寬度比對基準與新頁：首頁、搜尋、詳情、刊登、聊天室、驗證、收費、付款、結果。檢查色票、字體、卡片、圖示、導覽、狀態位置及可用性。PR 附實際畫面與尺寸；沒有截圖或實際走查不能標為已符合 Figma。

使用者說的「一樣」是沿用現有設計語言與既有頁外觀；新增必要欄位／頁面依同一元件系統延伸，不刪掉原有功能或擅改成另一種模板風格。
