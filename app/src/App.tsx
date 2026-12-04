/**
 * App shell & routing — 4 號為單一維護者（PARALLEL_CONTRACT）。
 * 讀路由參數後以 props 傳給頁面；導覽一律 navigate(path)。feature 不 import App。
 *
 * Role 5 pages and role 6 billing pages are feature-routed; verification still uses its design prototype.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { HomeGate } from './app/HomeGate';
import type { PageDeps, Services } from './contracts';
import {
  BookDetailPage, BrowsePage, ConditionGuidePage, DepartmentPage, DepartmentsPage, FavoritesPage, HomePage, NotificationsPage, PreferencesPage, PrivacyPage, SearchPage, loadPreferences,
} from './features/buyer';
import { ListingFormPage, ListingPreviewPage, ListingSuccessPage, ProfileEditPage, ProfilePage } from './features/seller';
import { ChatPage, InboxPage, useUnreadTotal } from './features/chat';
import { BillingHistoryPage, CheckoutPage, PaymentResultPage, SellerFeesPage } from './features/billing';
import { SetPasswordPage, VerifyEmailPage, VerifyCodePage, VerifyResultPage } from './features/auth';
import { BottomNav, type NavTab } from './ui';
import { DemoPage } from './app/DemoPage';
import { PendingRoutePage } from './app/PendingRoutePage';
import { RequireSignIn } from './app/RequireSignIn';
import { matchRoute, safeReturnTo, type MatchedRoute, type RouteName } from './app/routes';
import { useLocationPath } from './app/useLocation';
import { AUTH_MODE } from './app/authConfig';
import { useLang } from './i18n';

interface RenderArgs {
  deps: PageDeps;
  params: Record<string, string>;
  search: string;
  returnTo?: string;
  /** 換了示範身分 → 重新掛載頁面 */
  onIdentityChanged: () => void;
}

/** 真實驗證模式：刊登前要先登入政大帳號（QA-003）；課堂模擬模式直接顯示 */
function sellGate(a: RenderArgs, returnTo: string, title: string, page: ReactNode): ReactNode {
  if (AUTH_MODE !== 'nccu') return page;
  return <RequireSignIn auth={a.deps.services.auth} navigate={a.deps.navigate} returnTo={returnTo} title={title}>{page}</RequireSignIn>;
}

/** null = route not implemented yet → PendingRoutePage. */
const PAGES: Record<RouteName, ((a: RenderArgs) => ReactNode) | null> = {
  home: (a) => <HomeGate auth={a.deps.services.auth}><HomePage {...a.deps} /></HomeGate>,
  search: (a) => <SearchPage {...a.deps} search={a.search} />,
  bookDetail: (a) => <BookDetailPage {...a.deps} listingId={a.params.listingId} />,
  conditionGuide: (a) => <ConditionGuidePage {...a.deps} />,
  browse: (a) => <BrowsePage {...a.deps} />,
  browseCollection: (a) => <BrowsePage {...a.deps} collection={a.params.collection} />,
  departments: (a) => <DepartmentsPage {...a.deps} />,
  department: (a) => <DepartmentPage {...a.deps} departmentId={a.params.departmentId} />,
  preferences: (a) => <PreferencesPage {...a.deps} returnTo={a.returnTo} />,
  favorites: (a) => <FavoritesPage {...a.deps} />,
  notifications: (a) => <NotificationsPage {...a.deps} />,
  privacy: (a) => <PrivacyPage {...a.deps} />,
  demo: (a) => <DemoPage auth={a.deps.services.auth} navigate={a.deps.navigate} onChanged={a.onIdentityChanged} />,
  sell: (a) => sellGate(a, '/sell', 'Sell a book', <ListingFormPage {...a.deps} search={a.search} />),
  sellEdit: (a) => sellGate(a, `/sell/${encodeURIComponent(a.params.draftId)}/edit`, 'Edit draft', <ListingFormPage {...a.deps} search={a.search} draftId={a.params.draftId} />),
  sellPreview: (a) => <ListingPreviewPage {...a.deps} draftId={a.params.draftId} />,
  sellSuccess: (a) => <ListingSuccessPage {...a.deps} listingId={a.params.listingId} />,
  profile: (a) => <ProfilePage {...a.deps} />,
  profileEdit: (a) => <ProfileEditPage {...a.deps} />,
  verifyPassword: (a) => <SetPasswordPage {...a.deps} returnTo={a.returnTo} />,
  inbox: (a) => <InboxPage {...a.deps} search={a.search} />,
  chat: (a) => <ChatPage {...a.deps} conversationId={a.params.conversationId} />,
  verifyEmail: (a) => <VerifyEmailPage {...a.deps} returnTo={a.returnTo} />,
  verifyCode: (a) => <VerifyCodePage {...a.deps} returnTo={a.returnTo} challengeId={new URLSearchParams(a.search).get('challenge')} />,
  verifyResult: (a) => <VerifyResultPage {...a.deps} returnTo={a.returnTo} hasPreferences={Boolean(loadPreferences())} />,
  sellerFees: (a) => <SellerFeesPage {...a.deps} search={a.search} />,
  checkout: (a) => <CheckoutPage {...a.deps} orderId={a.params.orderId} />,
  paymentResult: (a) => <PaymentResultPage {...a.deps} orderId={a.params.orderId} />,
  billing: (a) => <BillingHistoryPage {...a.deps} />,
};

const PAGE_TITLE: Record<RouteName, string> = {
  home: 'Home', search: 'Search', bookDetail: 'Book details', conditionGuide: 'Condition guide',
  browse: 'All Courses', browseCollection: 'Courses', departments: 'Departments', department: 'Department', preferences: 'Preferences',
  favorites: 'My favorites', notifications: 'Notifications', privacy: 'Privacy notice', demo: 'Demo accounts', profileEdit: 'Edit profile', verifyPassword: 'Set your password',
  sell: 'Sell a book', sellEdit: 'Edit draft', sellPreview: 'Preview listing', sellSuccess: 'Listing published', profile: 'My profile',
  inbox: 'Messages', chat: 'Chat',
  verifyEmail: 'Verify email', verifyCode: 'Enter code', verifyResult: 'Verification result',
  sellerFees: 'Listing fee', checkout: 'Checkout', paymentResult: 'Payment result', billing: 'Billing history',
};

/** Which bottom tab is active; null hides the bar (chat composer / focused verify & checkout forms). */
const NAV_TAB: Record<RouteName, NavTab | null | 'hidden'> = {
  home: 'home', search: 'search', bookDetail: 'home', conditionGuide: 'home',
  browse: 'home', browseCollection: 'home', departments: 'home', department: 'home', preferences: 'hidden',
  favorites: 'profile', notifications: 'home', privacy: 'hidden', demo: 'hidden', profileEdit: 'profile', verifyPassword: 'hidden',
  sell: 'sell', sellEdit: 'sell', sellPreview: 'sell', sellSuccess: 'sell', profile: 'profile', inbox: 'chat', chat: 'hidden',
  verifyEmail: 'hidden', verifyCode: 'hidden', verifyResult: 'hidden',
  sellerFees: 'sell', checkout: 'hidden', paymentResult: 'sell', billing: 'profile',
};

export function App({ services }: { services: Services }) {
  const [path, navigate] = useLocationPath();
  useLang(); // 切換語言時整個殼層重新渲染
  const [sessionKey, setSessionKey] = useState(0); // bump to re-mount pages after identity change
  const route: MatchedRoute | null = useMemo(() => matchRoute(path), [path]);
  const deps: PageDeps = useMemo(() => ({ services, navigate }), [services, navigate]);
  const unread = useUnreadTotal(services, `${path}#${sessionKey}`); // 聊聊分頁的未讀數

  let content: ReactNode;
  let tab: NavTab | null | 'hidden' = null;
  if (!route) {
    content = (
      <PendingRoutePage title="Page not found" owner={4} exportName="(unknown route)" params={{ path }} navigate={navigate} />
    );
  } else {
    const name = route.def.name;
    const returnTo = safeReturnTo(route.query.get('returnTo'));
    const search = route.query.toString() ? `?${route.query.toString()}` : '';
    const render = PAGES[name];
    tab = NAV_TAB[name];
    content = render
      ? render({ deps, params: route.params, search, returnTo, onIdentityChanged: () => setSessionKey((k) => k + 1) })
      : (
        <PendingRoutePage
          title={PAGE_TITLE[name]} owner={route.def.owner} exportName={route.def.exportName}
          params={route.params} returnTo={returnTo} navigate={navigate}
        />
      );
  }

  return (
    <div className="app-frame">
      <main className="app-main" key={`${path}#${sessionKey}`}>
        {content}
      </main>
      {tab !== 'hidden' && <BottomNav active={tab} navigate={navigate} badges={{ chat: unread }} />}
    </div>
  );
}
