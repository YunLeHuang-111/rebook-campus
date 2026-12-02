/**
 * 示範身分（虛構）。身分與驗證狀態由 6 號的 auth 服務管理；6 號可直接沿用或擴充這份清單，但請保留以下 ID。
 * email 一律使用 example.com，不是真實信箱。
 */
import type { User } from '../contracts';
import { FIXTURE_IDS } from './ids';

const U = FIXTURE_IDS.users;

export const demoUsers: readonly User[] = [
  { id: U.buyer, displayName: '示範買家 小安', email: 'buyer@example.com', verificationStatus: 'demoVerified' },
  { id: U.sellerA, displayName: '示範賣家 阿哲', email: 'seller-a@example.com', verificationStatus: 'demoVerified' },
  { id: U.sellerB, displayName: '示範賣家 小葳', email: 'seller-b@example.com', verificationStatus: 'demoVerified' },
  { id: U.unverified, displayName: '未驗證訪客', email: 'guest@example.com', verificationStatus: 'unverified' },
];
