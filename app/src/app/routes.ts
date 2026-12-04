/**
 * Route table — 4號維護（PARALLEL_CONTRACT「路由與頁面 exports」）。
 * 純函式，無 React；5、6 不需直接 import，App 讀參數後以 props 傳給頁面。
 */

export type RouteName =
  // 4
  | 'home' | 'search' | 'bookDetail' | 'conditionGuide' | 'browse' | 'browseCollection' | 'departments' | 'department' | 'preferences'
  | 'favorites' | 'notifications' | 'privacy' | 'demo' | 'profileEdit' | 'verifyPassword'
  // 5
  | 'sell' | 'sellEdit' | 'sellPreview' | 'sellSuccess' | 'profile' | 'inbox' | 'chat'
  // 6
  | 'verifyEmail' | 'verifyCode' | 'verifyResult' | 'sellerFees' | 'checkout' | 'paymentResult' | 'billing';

export type RouteOwner = 4 | 5 | 6;

interface RouteDef {
  name: RouteName;
  pattern: string;
  owner: RouteOwner;
  /** 契約中的頁面 export 名稱 */
  exportName: string;
}

export const ROUTES: readonly RouteDef[] = [
  { name: 'home', pattern: '/', owner: 4, exportName: 'HomePage' },
  { name: 'search', pattern: '/search', owner: 4, exportName: 'SearchPage' },
  { name: 'bookDetail', pattern: '/books/:listingId', owner: 4, exportName: 'BookDetailPage' },
  { name: 'conditionGuide', pattern: '/condition-guide', owner: 4, exportName: 'ConditionGuidePage' },
  // 4 號 2026-12-02 新增（首頁方塊的書架頁；契約外，已記錄於 docs/ux/USER_FLOWS.md）
  { name: 'browse', pattern: '/browse', owner: 4, exportName: 'BrowsePage' },
  { name: 'browseCollection', pattern: '/browse/:collection', owner: 4, exportName: 'BrowsePage' },
  { name: 'departments', pattern: '/departments', owner: 4, exportName: 'DepartmentsPage' },
  { name: 'department', pattern: '/departments/:departmentId', owner: 4, exportName: 'DepartmentPage' },
  { name: 'preferences', pattern: '/onboarding/preferences', owner: 4, exportName: 'PreferencesPage' },
  // 4 號 2026-12-03 新增：收藏、通知（首頁鈴鐺）、隱私權說明（登入頁連結）
  { name: 'favorites', pattern: '/favorites', owner: 4, exportName: 'FavoritesPage' },
  { name: 'notifications', pattern: '/notifications', owner: 4, exportName: 'NotificationsPage' },
  { name: 'privacy', pattern: '/privacy', owner: 4, exportName: 'PrivacyPage' },
  // 展示用，網站上不放連結：切換示範帳號、重設示範資料
  { name: 'demo', pattern: '/demo', owner: 4, exportName: 'DemoPage' },
  // 4 號 2026-12-04 新增：編輯個人檔案獨立成一頁（含改密碼）；驗證信箱後設定密碼
  { name: 'profileEdit', pattern: '/profile/edit', owner: 4, exportName: 'ProfileEditPage' },
  { name: 'verifyPassword', pattern: '/verify/password', owner: 4, exportName: 'SetPasswordPage' },
  { name: 'sell', pattern: '/sell', owner: 5, exportName: 'ListingFormPage' },
  // 5 號提議（contracts.ts paths.editDraft）：續編草稿
  { name: 'sellEdit', pattern: '/sell/:draftId/edit', owner: 5, exportName: 'ListingFormPage' },
  { name: 'sellPreview', pattern: '/sell/:draftId/preview', owner: 5, exportName: 'ListingPreviewPage' },
  { name: 'sellSuccess', pattern: '/sell/:listingId/success', owner: 5, exportName: 'ListingSuccessPage' },
  { name: 'profile', pattern: '/profile', owner: 5, exportName: 'ProfilePage' },
  { name: 'inbox', pattern: '/messages', owner: 5, exportName: 'InboxPage' },
  { name: 'chat', pattern: '/messages/:conversationId', owner: 5, exportName: 'ChatPage' },
  { name: 'verifyEmail', pattern: '/verify', owner: 6, exportName: 'VerifyEmailPage' },
  { name: 'verifyCode', pattern: '/verify/code', owner: 6, exportName: 'VerifyCodePage' },
  { name: 'verifyResult', pattern: '/verify/result', owner: 6, exportName: 'VerifyResultPage' },
  { name: 'sellerFees', pattern: '/seller/fees', owner: 6, exportName: 'SellerFeesPage' },
  { name: 'checkout', pattern: '/checkout/:orderId', owner: 6, exportName: 'CheckoutPage' },
  { name: 'paymentResult', pattern: '/payment/:orderId/result', owner: 6, exportName: 'PaymentResultPage' },
  { name: 'billing', pattern: '/billing', owner: 6, exportName: 'BillingHistoryPage' },
];

export interface MatchedRoute {
  def: RouteDef;
  params: Record<string, string>;
  query: URLSearchParams;
}

function splitPath(path: string): string[] {
  return path.split('/').filter(Boolean);
}

/** Match a pathname (no origin). Returns null for unknown routes. */
export function matchRoute(pathWithQuery: string): MatchedRoute | null {
  const [rawPath, rawQuery = ''] = pathWithQuery.split('?', 2);
  const parts = splitPath(rawPath.split('#')[0]);
  for (const def of ROUTES) {
    const pat = splitPath(def.pattern);
    if (pat.length !== parts.length) continue;
    const params: Record<string, string> = {};
    let ok = true;
    for (let i = 0; i < pat.length; i++) {
      if (pat[i].startsWith(':')) {
        let value: string;
        try {
          value = decodeURIComponent(parts[i]);
        } catch {
          ok = false;
          break;
        }
        if (!value) { ok = false; break; }
        params[pat[i].slice(1)] = value;
      } else if (pat[i] !== parts[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { def, params, query: new URLSearchParams(rawQuery) };
  }
  return null;
}

/**
 * 登入／驗證返回只允許站內已知路由（契約）。
 * 拒絕：外部網址、protocol-relative（//evil）、反斜線、未知路徑、驗證頁自身（避免迴圈）。
 */
export function safeReturnTo(candidate: string | null | undefined): string | undefined {
  if (!candidate) return undefined;
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) return undefined;
  if (/[\u0000-\u001f]/.test(candidate)) return undefined;
  const match = matchRoute(candidate);
  if (!match) return undefined;
  if (['verifyEmail', 'verifyCode', 'verifyResult', 'verifyPassword', 'preferences'].includes(match.def.name)) return undefined;
  return candidate;
}

/** Build `/verify?returnTo=…` for pages that need demoVerified first. */
export function verifyPath(returnTo: string): string {
  const safe = safeReturnTo(returnTo);
  return safe ? `/verify?returnTo=${encodeURIComponent(safe)}` : '/verify';
}

export function bookPath(listingId: string): string {
  return `/books/${encodeURIComponent(listingId)}`;
}

export function chatPath(conversationId: string): string {
  return `/messages/${encodeURIComponent(conversationId)}`;
}
