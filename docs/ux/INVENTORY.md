# 既有設計盤點（UX-01）

更新：2026-12-02，4 號。依據 design/ 本地檔案；未讀取遠端 Figma，不宣稱已同步。

## 有效基準（app 以此為準）

| 來源 | 內容 | app 對應 |
| --- | --- | --- |
| design/build_design.py | 色票 `C`、17 個 icon path、元件 Button／Chip／Badge／Book card／Bottom nav 尺寸 | app/src/styles/tokens.css、app/src/ui/ |
| design/design-spec.json | 由產生器輸出的 15 個畫面節點（signup、preferences、search、product、chat、sell、profile、inbox…） | 版面尺寸、字級參考 |
| design/preview.html | HTML 互動預覽（402×874）、書封 `.book` 樣式、價格滑桿 | BookCover placeholder、SearchPage 價格滑桿 |
| design/*.png | 歷次截圖（preview-v3、product-layout-doris、bottom-navigation-update…） | 視覺比對；內容（書名、賣家）為歷史示範，不當作資料 |
| design/rebook-figma-plugin(.zip) | Figma 匯入外掛 | **不修改、不重跑**（避免覆寫手工互動） |

| design/figma-2026-12-02/*.png | 4 號 2026-12-02 從 Figma 檔 `pDjASJ5azFIP9fjTTfk129` 截的 9 個畫面（00 首頁、01 驗證、02 偏好、04 搜尋、05 詳情、06 聊天、07 販售、08 個人頁、09 訊息） | **目前最新視覺基準**；HomePage 依 00-home 實作 |

## 缺口

- 原首頁原本不在 repo；2026-12-02 已補截圖 `design/figma-2026-12-02/00-home.png`：標題＋鈴鐺、搜尋、Find by Course（All／Required／Popular）、Browse by Department（MIS／STAT／PSY／ECON）、Popular Textbook 卡片。
- 舊設計沒有：交易燈號、老師／學年學期欄位、逐章書況、驗證／上架費／付款頁。這些依 FIGMA_STYLE 用既有元件延伸。
- 舊搜尋頁的「Condition: Any／Like new／Good」籌碼：v2 書況改為逐章三維度，不再是單一等級，因此搜尋頁同位置改為「Trade status」籌碼（同一 Chip 元件）。
- 舊商品頁「Save」按鈕：契約沒有收藏服務，不做假功能；同位置改為「Guide」次要按鈕（開書況指南），保留雙按鈕版型。
- 「NCCU student verified」字樣：MVP 規定改為「示範驗證完成」，不得暗示正式驗證。

## 歷史備份

design/README 提到的舊版延伸狀態與 `rebook-figma-plugin 2/`（.gitignore 排除）屬歷史備份，不作為 app 基準。
