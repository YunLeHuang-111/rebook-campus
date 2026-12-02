# 展示畫面（買家）

本機 `cd app && npm install && npm run dev` → <http://localhost:5173>。目前為 stub 示範資料（全部虛構）。預設身分 Wayne Huang（未驗證）；首頁最下方「Demo identity」可切換。

| 畫面 | 網址 | 截圖 |
| --- | --- | --- |
| 首頁（Figma 00） | `/` | [402](assets/402-home.png) |
| All Courses 書架 | `/browse` | [402](assets/402-browse.png) |
| Required Courses | `/browse/required` | [402](assets/402-required.png) |
| Popular Courses（刊登數最多） | `/browse/popular` | [402](assets/402-popular.png) |
| 全部學院與科系 | `/departments` | [402](assets/402-departments.png) |
| 經濟學系書架（必修） | `/departments/econ` | [402](assets/402-dept-econ.png) |
| 資管系書架 | `/departments/mis` | [402](assets/402-dept-mis.png) |
| 尚未建立必修清單的系（歷史） | `/departments/history` | [402](assets/402-dept-history.png) |
| 學院／科系搜尋 | `/search?dept=mis` | [402](assets/402-search.png) |
| 老師＋115 上學期精準搜尋 | `/search?teacher=王示範&year=114&semester=first` | [402](assets/402-search.png)、[360](assets/360-search.png) |
| 無結果（錯版次） | `/search?teacher=陳範例&edition=第13版` | [402](assets/402-search-empty.png) |
| 完整揭露：第3章劃記、第5章作答、第8章筆記 | `/books/listing-demo-acc14-a` | [402](assets/402-detail-complete.png)、[360](assets/360-detail-complete.png) |
| 部分揭露＋保留中 | `/books/listing-demo-acc14-b` | [402](assets/402-detail-partial-reserved.png) |
| 已售出 | `/books/listing-demo-acc13-b` | [402](assets/402-detail-sold.png) |
| 未揭露＋已售出 | `/books/listing-demo-acc13-b` | [402](assets/402-detail-unknown.png) |
| 書況指南 | `/condition-guide` | [402](assets/402-guide.png) |
| 驗證暫代頁（帶 returnTo） | `/verify?returnTo=/books/listing-demo-acc14-a` | [402](assets/402-pending-verify.png) |

截圖為整頁截圖，固定的底部導覽與黏底按鈕會出現在圖中段，實際瀏覽時在畫面底部。

## 4 號設計原型（5 號正式頁合併前）

切換成「示範賣家 阿哲」（首頁最下方 Demo identity）再看：

> 2026-12-02 起 catalog／chat 已改用 5 號正式服務與示範資料（`listing-demo-*`、`user-demo-*`）；本頁截圖為整合前所拍，畫面結構相同、資料不同。

| 畫面 | 網址 | 截圖 |
| --- | --- | --- |
| 販售（Figma 07） | `/sell` | [402](assets/402-sell.png) |
| 刊登預覽 | 販售頁填完按 Preview listing | [402](assets/402-preview.png) |
| 自己的商品詳情 | `/books/listing-demo-acc14-a` | [402](assets/402-detail-own.png) |
| 個人頁（Figma 08） | `/profile` | [402](assets/402-profile.png) |
| 訊息列表（Figma 09） | `/messages` | [402](assets/402-inbox.png) |
| 聊天室（Figma 06） | `/messages/conv-demo-buyer-acc14-b`（切換成示範買家 小安） | [402](assets/402-chat-viewport.png) |

要從頭重來：首頁 Demo identity 的「Reset demo data」。

## 登錄 → 驗證 → 個人化（Figma 01、02）

首頁最下方 Demo identity 按「Try sign-up flow」，或直接開 `/verify`。示範碼 **123456**，不寄真信。

| 畫面 | 網址 | 截圖 |
| --- | --- | --- |
| 登錄／寄碼（Figma 01，6 號頁的原型） | `/verify` | [402](assets/402-verify.png) |
| 輸入驗證碼 | `/verify/code?challenge=…` | [402](assets/402-verify-code.png) |
| 驗證結果 | `/verify/result` | [402](assets/402-verify-result.png) |
| 個人化（Figma 02） | `/onboarding/preferences` | [402](assets/402-preferences.png) |
