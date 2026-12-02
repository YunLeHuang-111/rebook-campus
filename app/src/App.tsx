/**
 * App shell & routing — 4 號為單一維護者（PARALLEL_CONTRACT）。
 * 讀路由參數後以 props 傳給頁面；導覽一律 navigate(path)。feature 不 import App。
 *
 * ▶ 5／6 合併 feature 後：在 PAGES 表把對應的 null 換成 index.ts 匯出的頁面，例如
 *     import { ListingFormPage, … } from './features/seller';
 *     sell: (p) => <ListingFormPage {...p.deps} />,
 */
import { useMemo, useState, type ReactNode } from 'react';
import type { PageDeps, Services } from './contracts';
import {
  BookDetailPage, BrowsePage, ConditionGuidePage, DepartmentPage, DepartmentsPage, HomePage, PreferencesPage, SearchPage, loadPreferences,
} from './features/buyer';
import {
  ChatPrototype, InboxPrototype, ListingFormPrototype, ListingPreviewPrototype, ListingSuccessPrototype, ProfilePrototype,
  VerifyPrototype, VerifyResultPrototype,
} from './prototypes';
import { BottomNav, type NavTab } from './ui';
import { DemoIdentityPanel } from './app/DemoIdentityPanel';
import { PendingRoutePage } from './app/PendingRoutePage';
import { matchRoute, safeReturnTo, type MatchedRoute, type RouteName } from './app/routes';
import { useLocationPath } from './app/useLocation';
import { SERVICE_MODE } from './app/services';
import { AUTH_MODE } from './app/authConfig';
import { listDemoUsers } from './stubs/authBilling';

interface RenderArgs {
  deps: PageDeps;
  params: Record<string, string>;
  search: string;
  returnTo?: string;
}

/** null = route owned by 5/6 and not merged yet → PendingRoutePage. */
const PAGES: Record<RouteName, ((a: RenderArgs) => ReactNode) | null> = {
  home: (a) => <HomePage {...a.deps} />,
  search: (a) => <SearchPage {...a.deps} search={a.search} />,
  bookDetail: (a) => <BookDetailPage {...a.deps} listingId={a.params.listingId} />,
  conditionGuide: (a) => <ConditionGuidePage {...a.deps} />,
  browse: (a) => <BrowsePage {...a.deps} />,
  browseCollection: (a) => <BrowsePage {...a.deps} collection={a.params.collection} />,
  departments: (a) => <DepartmentsPage {...a.deps} />,
  department: (a) => <DepartmentPage {...a.deps} departmentId={a.params.departmentId} />,
  preferences: (a) => <PreferencesPage {...a.deps} returnTo={a.returnTo} />,
  // 5 — 暫接 4 號設計原型（prototypes/）；5 號正式頁合併後改接 features/seller、features/chat
  sell: (a) => <ListingFormPrototype {...a.deps} search={a.search} />,
  sellEdit: (a) => <ListingFormPrototype {...a.deps} search={a.search} draftId={a.params.draftId} />,
  sellPreview: (a) => <ListingPreviewPrototype {...a.deps} draftId={a.params.draftId} />,
  sellSuccess: (a) => <ListingSuccessPrototype {...a.deps} listingId={a.params.listingId} />,
  profile: (a) => <ProfilePrototype {...a.deps} />,
  inbox: (a) => <InboxPrototype {...a.deps} search={a.search} />,
  chat: (a) => <ChatPrototype {...a.deps} conversationId={a.params.conversationId} />,
  // 6
  // 6 — 驗證頁暫接 4 號設計原型；6 號正式頁合併後改接 features/auth
  verifyEmail: (a) => <VerifyPrototype {...a.deps} returnTo={a.returnTo} search={a.search} />,
  verifyCode: (a) => <VerifyPrototype {...a.deps} returnTo={a.returnTo} search={a.search} />,
  verifyResult: (a) => <VerifyResultPrototype {...a.deps} returnTo={a.returnTo} hasPreferences={Boolean(loadPreferences())} />,
  sellerFees: null, checkout: null, paymentResult: null, billing: null,
};

const PAGE_TITLE: Record<RouteName, string> = {
  home: 'Home', search: 'Search', bookDetail: 'Book details', conditionGuide: 'Condition guide',
  browse: 'All Courses', browseCollection: 'Courses', departments: 'Departments', department: 'Department', preferences: 'Preferences',
  sell: 'Sell a book', sellEdit: 'Edit draft', sellPreview: 'Preview listing', sellSuccess: 'Listing published', profile: 'My profile',
  inbox: 'Messages', chat: 'Chat',
  verifyEmail: 'Verify email', verifyCode: 'Enter code', verifyResult: 'Verification result',
  sellerFees: 'Listing fee', checkout: 'Checkout', paymentResult: 'Payment result', billing: 'Billing history',
};

/** Which bottom tab is active; null hides the bar (chat composer / focused verify & checkout forms). */
const NAV_TAB: Record<RouteName, NavTab | null | 'hidden'> = {
  home: 'home', search: 'search', bookDetail: 'home', conditionGuide: 'home',
  browse: 'home', browseCollection: 'home', departments: 'home', department: 'home', preferences: 'hidden',
  sell: 'sell', sellEdit: 'sell', sellPreview: 'sell', sellSuccess: 'sell', profile: 'profile', inbox: 'chat', chat: 'hidden',
  verifyEmail: 'hidden', verifyCode: 'hidden', verifyResult: 'hidden',
  sellerFees: 'sell', checkout: 'hidden', paymentResult: 'sell', billing: 'profile',
};

export function App({ services }: { services: Services }) {
  const [path, navigate] = useLocationPath();
  const [sessionKey, setSessionKey] = useState(0); // bump to re-mount pages after identity change
  const route: MatchedRoute | null = useMemo(() => matchRoute(path), [path]);
  const deps: PageDeps = useMemo(() => ({ services, navigate }), [services, navigate]);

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
      ? render({ deps, params: route.params, search, returnTo })
      : (
        <PendingRoutePage
          title={PAGE_TITLE[name]} owner={route.def.owner} exportName={route.def.exportName}
          params={route.params} returnTo={returnTo} navigate={navigate}
        />
      );
  }

  const showDemoPanel = SERVICE_MODE !== 'live' && route?.def.name === 'home';

  return (
    <div className="app-frame">
      {SERVICE_MODE !== 'live' && (
        <p className="app-stub-banner" role="note">{AUTH_MODE === 'nccu' ? 'NCCU email sign-in · demo listings & mock payment · 示範資料' : 'Demo data · role 6 sign-in & payment still stubbed · 示範資料'}</p>
      )}
      <main className="app-main" key={`${path}#${sessionKey}`}>
        {content}
        {showDemoPanel && (
          <DemoIdentityPanel auth={services.auth} users={listDemoUsers()} onChanged={() => setSessionKey((k) => k + 1)} navigate={navigate} />
        )}
      </main>
      {tab !== 'hidden' && <BottomNav active={tab} navigate={navigate} />}
    </div>
  );
}
