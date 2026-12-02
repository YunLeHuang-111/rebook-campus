/**
 * 示範對話（虛構）。展示保留中商品的洽談，以及已售出商品既有對話仍可讀、可售後詢問。
 */
import type { Conversation, Message } from '../contracts';
import { FIXTURE_IDS } from './ids';

const U = FIXTURE_IDS.users;
const L = FIXTURE_IDS.listings;
const C = FIXTURE_IDS.conversations;

export const demoConversations: readonly Conversation[] = [
  {
    id: C.buyerAcc14B,
    listingId: L.accounting14SellerB,
    buyerId: U.buyer,
    sellerId: U.sellerB,
    createdAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: C.buyerAcc13B,
    listingId: L.accounting13SellerB,
    buyerId: U.buyer,
    sellerId: U.sellerB,
    createdAt: '2026-11-27T10:00:00.000Z',
  },
];

export const demoMessages: readonly Message[] = [
  {
    id: 'msg-demo-1',
    conversationId: C.buyerAcc14B,
    senderId: U.buyer,
    text: '請問這本是王示範老師 114 上學期用的第14版嗎？',
    createdAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'msg-demo-2',
    conversationId: C.buyerAcc14B,
    senderId: U.sellerB,
    text: '是的，我先幫你保留，週五可以面交嗎？',
    createdAt: '2026-11-25T09:30:00.000Z',
  },
  {
    id: 'msg-demo-3',
    conversationId: C.buyerAcc13B,
    senderId: U.buyer,
    text: '想買第13版，還有嗎？',
    createdAt: '2026-11-27T10:00:00.000Z',
  },
  {
    id: 'msg-demo-4',
    conversationId: C.buyerAcc13B,
    senderId: U.sellerB,
    text: '已經賣給你囉，謝謝！有問題可以再問我。',
    createdAt: '2026-11-28T12:00:00.000Z',
  },
];
