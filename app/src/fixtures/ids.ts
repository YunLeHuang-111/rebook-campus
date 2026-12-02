/**
 * 示範資料的固定 ID（5 號維護）。測試案例、展示腳本與 6 號的 auth fixtures 都引用這裡，請勿改值。
 * 所有人名、課程、書籍皆為虛構，不代表政大真實課程或老師用書。
 */
export const FIXTURE_IDS = {
  users: {
    /** 示範驗證完成的買家 */
    buyer: 'user-demo-buyer',
    /** 示範驗證完成的賣家 A */
    sellerA: 'user-demo-seller-a',
    /** 示範驗證完成的賣家 B */
    sellerB: 'user-demo-seller-b',
    /** 尚未驗證的訪客；可瀏覽，不能聯絡／付款／發布 */
    unverified: 'user-demo-unverified',
  },
  listings: {
    /** 會計學原理 第14版，賣家 A，可購買，逐章完整揭露（含第3章劃記、第5章已作答、第8章筆記），兩位老師兩學年 */
    accounting14SellerA: 'listing-demo-acc14-a',
    /** 會計學原理 第14版，賣家 B，保留中，部分揭露 */
    accounting14SellerB: 'listing-demo-acc14-b',
    /** 會計學原理 第13版，賣家 B，已售出，未揭露書況 */
    accounting13SellerB: 'listing-demo-acc13-b',
    /** 個體經濟學 第5版，賣家 A，可購買，部分揭露 */
    micro5SellerA: 'listing-demo-micro5-a',
    /** 賣家 A 未完成草稿 */
    draftSellerA: 'listing-demo-draft-a',
    /** 賣家 B 待付款草稿（資料完整） */
    pendingSellerB: 'listing-demo-pending-b',
  },
  conversations: {
    /** 買家 × 賣家 B × 會計學 14 版（保留中） */
    buyerAcc14B: 'conv-demo-buyer-acc14-b',
    /** 買家 × 賣家 B × 會計學 13 版（已售出，售後詢問） */
    buyerAcc13B: 'conv-demo-buyer-acc13-b',
  },
} as const;
