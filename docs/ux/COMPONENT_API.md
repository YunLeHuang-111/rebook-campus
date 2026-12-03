# 共用元件 API（app/src/ui）

4 號維護。5、6 一律 `import { … } from '../../ui'`，不要複製 CSS 或另寫品牌色。樣式只用 `app/src/styles/tokens.css` 的 `var(--…)`。新增元件或 token 先找 4 號。

| 元件 | Props（* 必填） | 說明 |
| --- | --- | --- |
| `Button` | children*, variant `'primary'｜'secondary'｜'text'`, loading, disabled, fullWidth, icon, type, onClick, 其他 button 屬性 | primary＝Figma 棕底 50px；secondary＝杏色底 48px。`loading` 會停用點擊並設 aria-busy，用來防重複送出 |
| `TextField` | label*, value*, onChange(value)*, error, hint, icon, hideLabel, shape `'field'｜'pill'`, disabled, 其他 input 屬性 | error 顯示文字＋aria-invalid；`pill` 為搜尋框 |
| `SelectField` | label*, value*, onChange(value)*, options* `{value,label,disabled?}[]`, placeholder（產生 value="" 選項）, error, hint, hideLabel, disabled | |
| `Card` | children*, tone `'card'｜'field'｜'plain'`, as, padding `'none'｜'sm'｜'md'` | field 卡片內的輸入框自動改白底細框 |
| `Badge` | children*, tone `'neutral'｜'info'｜'warning'｜'danger'｜'success'`, icon | neutral＝Figma Badge / Verified 外觀 |
| `Chip` | children*, selected*, onClick*, disabled | Figma Chip Default/Selected，aria-pressed |
| `EmptyState` | title*, description, icon, actionLabel, onAction | 查無結果、空列表 |
| `ErrorState` | message*, title, code, actionLabel, onAction | 顯示服務 error.message 與 code，不吞錯誤 |
| `LoadingState` | label | |
| `BottomNav` | active `NavTab｜null`*, navigate* | **App 統一渲染**，頁面不要自己放 |
| `PageHeader` | title*, onBack, backLabel, variant `'nav'｜'large'`, trailing | nav＝返回／置中標題；large＝Sell、Messages 的大標題 |
| `BookCover` | title*, coverUrl, size `'sm'｜'md'｜'lg'` | 缺封面時用共用 placeholder（契約要求） |
| `MockNotice` | children*, title | **驗證、付款頁必用**的模擬標示 |
| `TradeStatusIndicator` | status* `TradeStatus`, variant `'rail'｜'panel'｜'inline'` | 交易燈號：rail＝卡片最左、書封左側；panel＝詳情主區左側；inline＝聊天摘要／列表。永遠 icon＋文字 |
| `ListingCard` | listing*, href*, navigate*, matchedUse, mismatch, footer, as `'li'｜'div'` | 共用商品卡：[燈號 rail｜書封｜資訊]；footer 放在連結外（例如個人頁狀態按鈕） |
| `CourseUseLine` | use*, variant `'compact'｜'full'`, matched | 老師用書紀錄；來源只寫 Seller-reported／Demo data |
| `BottomNav` 徽章 | `badges={{ chat: n }}` | 分頁圖示右上的紅色數字（未讀數），0 不顯示；超過 99 顯示 99+ |
| `ChapterConditionList` | listing*（chapterConditions、totalChapters、chapterDisclosure） | 逐章書況；缺章顯示 Unknown |
| `Icon` | name*, size, color, strokeWidth, label | 路徑取自 build_design.py；另加 MVP 用的 close／pause／alert／info／question／pencil（個人頁 Edit profile），同 1.7 線寬 |

輔助：`DEPARTMENT_OPTIONS`、`departmentLabel(code)`；`buildChapterRows`、`conditionSummary`、`DISCLOSURE_META`；`formatTwd(n)` → `NT$ 1,000`；`formatShortId(id)` → `#920E94A5`（訂單等長 ID 的短顯示，完整 ID 放 title）；`formatAcademicTerm(115,'first')` → `AY 115 · 1st semester (115-1)`；`SEMESTER_LABEL`；`VERIFICATION_LABEL.demoVerified` → `Demo verified`（中文介面為「示範驗證」）；`TRADE_STATUS_META[status]` 的 label／zh／description。

## 給 5／6 的使用規則

- 頁面最外層用 `<div style={{display:'flex',flexDirection:'column',gap:18}}>` 或自己 feature 的 class；App 已提供 24px 左右邊距與底部導覽留白。
- 聊天頁（/messages/:id）、驗證頁、checkout：App 已隱藏底部導覽，固定在底部的輸入列／按鈕請自行放 `position: sticky; bottom: 0`。
- 交易狀態只用 `TradeStatusIndicator`；不要用紅黃綠表示書況或錯誤。
- 錯誤文字用 `TextField`／`SelectField` 的 `error`；全頁錯誤用 `ErrorState`。
- 焦點：按鈕／連結用全站 `:focus-visible` 外框；欄位用 `.rb-field__control:focus-within` 的 2px 棕色框。自訂輸入元件請沿用，不要只改邊框顏色。
- 5、6 號頁面的共用版面 class（`proto-*`、`onb-*`）在 `src/styles/pages.css`，由 main.tsx 全站載入，不要在 feature 裡再 import。
- 語系（2026-12-03 起）：介面有繁體中文與英文，在「我的頁面」的「語言 · Language」切換（`LanguageSetting` 元件，登出狀態也看得到），記在 localStorage `rebook.lang`；第一次依瀏覽器語言。程式名稱一律「ReBook NCCU」不翻譯；書名、老師、課程、科系名稱是資料，不翻譯。
  - 頁面文字寫英文並用 `t('...')` 包起來，再到 `src/i18n/zh.ts` 加中文；含數字用 `t('Resend in {n}s', { n })`。`src/i18n/i18n.test.ts` 會檢查每個 `t('...')` 都有中文。
  - 共用元件（Button、TextField、SelectField、PageHeader、EmptyState／ErrorState／LoadingState、MockNotice、Chip、Badge、BottomNav）收到字串會自己翻譯，傳英文原文即可。
  - 服務回傳的訊息用 `tr(message)` 顯示：英文訊息在中文介面翻成中文；5／6 號服務的中文訊息在英文介面翻成英文（`src/i18n/enFromZh.ts`）。服務新增訊息時請一併補字典。
  - 日期時間用 `locale()`；固定標籤表用 `tRecord({...})`。
