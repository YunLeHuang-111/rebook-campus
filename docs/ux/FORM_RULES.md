# 表單規則（共用＋買家）

4 號主責共用與買家；5、6 在下方各自段落補自己的欄位。

## 共用規則

- 每個欄位都有可見 label（搜尋 pill 例外，用 sr-only label）；錯誤用文字顯示在欄位下方並設 aria-invalid，不只用顏色。
- 送出中按鈕使用 `Button loading`，期間不可再點；失敗時保留使用者輸入。
- 文字輸入一律 trim 後判斷；長中文老師名／課名可換行，不截斷。
- 觸控目標至少 44×44px；焦點外框 2px 品牌棕。
- 服務錯誤顯示 `error.message`；全頁錯誤用 `ErrorState` 並提供重試。

## 買家搜尋（4）

| 欄位 | 規則 |
| --- | --- |
| 關鍵字 | 選填，最多 200 字，trim |
| College／Department | 選填；學院 12 個、科系 43 個（reference/nccu.ts）；選學院會過濾科系，選科系會帶出學院 |
| Teacher／Course | 選填，最多 100 字，trim、不分大小寫、包含比對；必須與其他課程條件同一筆紀錄 |
| Edition | 選填，下拉；正規化後完全相等 |
| 價格 | 0–2,000，步進 50；最低 < 最高；2,000＝不設上限 |
| Trade status | Any／Available／Reserved／Sold |

URL 中不合法的值（非數字學年、未知學期／狀態、負價格）會被忽略，不猜測。

## 刊登（5 補；4 號原型已實作的版本）

規則唯一來源為 5 號 `app/src/services/listingValidation.ts`（限制值見 contracts.ts `LISTING_LIMITS`）；4 號原型 `prototypes/validation.ts` 只把 5 號欄位路徑對應到表單欄位。摘要：書名 1–200、版次 1–100、作者 ≤100、描述 ≤2000、書價 1–999,999 整數；課程紀錄 1–10 筆，老師／課程 1–100 字、民國學年度 100–200、學期必選、版次與商品一致；章號 1–999 不重複、章名 ≤100、說明 ≤1000、每章照片 ≤5；complete 需總章數且 1..N 齊全、partial 至少 1 章；其他瑕疵需列出或勾「No known defects」（`noKnownDefects`，兩者不能並存）。草稿儲存不跑發布驗證；Preview 時跑，錯誤列在頂部並保留輸入。

## 驗證／上架費／付款（6 補）

（待 6 號補）
