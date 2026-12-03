/** Browser-local mock billing service. It never contacts a payment provider. */
import {
  isVerified, err, ok,
  type BillingDeps, type BillingService, type FeeOrder, type Id, type PaymentOutcome, type Result, type User,
} from '../contracts';
import { LISTING_FEE } from '../config/fees';
import { validateForPublish } from './listingValidation';
import { createStorage, type ScopedStorage } from './storage';

const KEY_ORDERS = 'orders';
const delay = () => new Promise((resolve) => setTimeout(resolve, 100));
const newId = () => {
  const cryptoApi = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  return `order-${cryptoApi?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`;
};

function matchesPricing(order: FeeOrder): boolean {
  return order.providerMode === 'mock'
    && order.pricingVersion === LISTING_FEE.pricingVersion
    && order.amountTwd === LISTING_FEE.amountTwd
    && order.currency === LISTING_FEE.currency;
}

export interface BillingServiceImpl extends BillingService {
  readonly isPersistent: boolean;
}

export function createBillingService(deps: BillingDeps, storage: ScopedStorage = createStorage('billing')): BillingServiceImpl {
  const loadOrders = (): Result<FeeOrder[]> => {
    const result = storage.seedIfMissing<FeeOrder[]>(KEY_ORDERS, () => []);
    return result.ok ? ok(result.data.value) : result;
  };

  async function getVerifiedUser(): Promise<Result<User>> {
    const result = await deps.getCurrentUser();
    if (!result.ok) return result;
    if (!result.data) return err('UNVERIFIED', '請先登入才能繼續付款');
    if (!isVerified(result.data.verificationStatus)) return err('UNVERIFIED', '請先完成身分驗證才能付款');
    return ok(result.data);
  }

  async function loadPayableDraft(draftId: Id, user: User) {
    const result = await deps.getDraft(draftId);
    if (!result.ok) return result;
    if (result.data.sellerId !== user.id) return err('NOT_FOUND', '找不到這份刊登草稿');
    if (result.data.publicationStatus !== 'pendingPayment') return err('CONFLICT', '請先從預覽頁確認刊登資料');
    const validation = validateForPublish(result.data);
    if (!validation.ok) return validation;
    return result;
  }

  return {
    get isPersistent() { return storage.isPersistent; },

    async quoteListingFee(draftId) {
      await delay();
      const user = await getVerifiedUser();
      if (!user.ok) return user;
      const draft = await loadPayableDraft(draftId, user.data);
      if (!draft.ok) return draft;
      return ok({ draftId, revision: draft.data.revision, amountTwd: LISTING_FEE.amountTwd, currency: LISTING_FEE.currency, pricingVersion: LISTING_FEE.pricingVersion });
    },

    async createOrder(draftId) {
      await delay();
      const user = await getVerifiedUser();
      if (!user.ok) return user;
      const draft = await loadPayableDraft(draftId, user.data);
      if (!draft.ok) return draft;
      const all = loadOrders();
      if (!all.ok) return all;
      const prior = all.data.filter((order) => order.sellerId === user.data.id && order.draftId === draftId);
      const paid = prior.find((order) => order.status === 'succeeded');
      if (paid) {
        if (paid.revision === draft.data.revision && matchesPricing(paid)) return ok(paid);
        return err('CONFLICT', '此刊登已有付款紀錄。請至付款紀錄查看，勿重新付款。');
      }
      const pending = prior.find((order) => order.revision === draft.data.revision
        && matchesPricing(order) && (order.status === 'pending' || order.status === 'processing'));
      if (pending) return ok(pending);
      const order: FeeOrder = {
        id: newId(), sellerId: user.data.id, draftId, revision: draft.data.revision,
        amountTwd: LISTING_FEE.amountTwd, currency: LISTING_FEE.currency, pricingVersion: LISTING_FEE.pricingVersion,
        status: 'pending', providerMode: 'mock', createdAt: new Date().toISOString(),
      };
      const saved = storage.write(KEY_ORDERS, [...all.data, order]);
      return saved.ok ? ok(order) : saved;
    },

    async getOrder(orderId) {
      await delay();
      const user = await deps.getCurrentUser();
      if (!user.ok) return user;
      if (!user.data) return err('UNVERIFIED', '請先登入才能查看付款紀錄');
      const all = loadOrders();
      if (!all.ok) return all;
      const order = all.data.find((item) => item.id === orderId && item.sellerId === user.data!.id);
      return order ? ok(order) : err('NOT_FOUND', '找不到這筆付款訂單');
    },

    async simulatePayment(orderId, outcome: PaymentOutcome) {
      await delay();
      const user = await getVerifiedUser();
      if (!user.ok) return user;
      const initial = loadOrders();
      if (!initial.ok) return initial;
      const order = initial.data.find((item) => item.id === orderId && item.sellerId === user.data.id);
      if (!order) return err('NOT_FOUND', '找不到這筆付款訂單');
      if (order.status === 'succeeded') return ok(order);
      const draft = await loadPayableDraft(order.draftId, user.data);
      if (!draft.ok) return draft;
      if (draft.data.revision !== order.revision || !matchesPricing(order)) {
        return err('CONFLICT', '草稿版本或費率已變更，請重新確認費用');
      }

      // Re-read after async draft checks so a concurrent result or order is never overwritten.
      const all = loadOrders();
      if (!all.ok) return all;
      const index = all.data.findIndex((item) => item.id === orderId && item.sellerId === user.data.id);
      const current = all.data[index];
      if (!current) return err('NOT_FOUND', '找不到這筆付款訂單');
      if (current.status === 'succeeded') return ok(current);
      if (current.status !== 'pending' && current.status !== 'processing') {
        return err('CONFLICT', '此訂單已結束，請回上架費頁重新建立訂單');
      }
      if (all.data.some((item) => item.draftId === order.draftId
        && item.sellerId === user.data.id && item.status === 'succeeded')) {
        return err('CONFLICT', '此刊登已有付款紀錄，請至付款紀錄查看');
      }
      const status: FeeOrder['status'] = outcome === 'success' ? 'succeeded' : outcome === 'failure' ? 'failed' : 'cancelled';
      const updated = { ...order, status };
      const next = [...all.data];
      next[index] = updated;
      const saved = storage.write(KEY_ORDERS, next);
      return saved.ok ? ok(updated) : saved;
    },

    async listOwnOrders() {
      await delay();
      const user = await deps.getCurrentUser();
      if (!user.ok) return user;
      if (!user.data) return err('UNVERIFIED', '請先登入才能查看付款紀錄');
      const all = loadOrders();
      if (!all.ok) return all;
      return ok(all.data.filter((order) => order.sellerId === user.data!.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },

    async getPaidEntitlement(draftId, orderId, revision) {
      await delay();
      const user = await deps.getCurrentUser();
      if (!user.ok) return user;
      if (!user.data || !isVerified(user.data.verificationStatus)) return err('UNVERIFIED', '付款身分尚未驗證');
      const all = loadOrders();
      if (!all.ok) return all;
      const order = all.data.find((item) => item.id === orderId && item.sellerId === user.data!.id);
      if (!order || order.draftId !== draftId || order.revision !== revision) return ok({ paid: false });
      return ok({ paid: order.status === 'succeeded' && matchesPricing(order) });
    },
  };
}
