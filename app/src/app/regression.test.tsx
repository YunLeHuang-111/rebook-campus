import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../App';
import { paths } from '../contracts';
import { syncNotices } from '../features/buyer/notifications';
import { setLang } from '../i18n';
import { DEMO_PEOPLE } from './demoShelf';
import { createServices } from './services';

vi.mock('./authConfig', async (importOriginal) => ({
  ...await importOriginal<typeof import('./authConfig')>(),
  AUTH_MODE: 'mock',
}));

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
});

afterEach(() => {
  cleanup();
  setLang('en');
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  history.replaceState(null, '', '/');
});

function open(path: string) {
  act(() => {
    history.replaceState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

it('switches language in My profile and opens the bilingual privacy notice from sign-in', async () => {
  open(paths.profile());
  render(<App services={createServices()} />);
  fireEvent.click(await screen.findByRole('radio', { name: '繁體中文' }));
  expect(screen.getByRole('heading', { name: '我的頁面' })).toBeTruthy();
  expect(document.documentElement.lang).toBe('zh-Hant');
  open(paths.verify());
  fireEvent.click(await screen.findByRole('link', { name: '隱私權說明' }));
  expect(location.pathname).toBe('/privacy');
  expect(screen.getByRole('heading', { name: '付款' })).toBeTruthy();

  open(paths.profile());
  fireEvent.click(await screen.findByRole('radio', { name: 'English' }));
  expect(screen.getByRole('heading', { name: 'My profile' })).toBeTruthy();
  open(paths.verify());
  fireEvent.click(await screen.findByRole('link', { name: 'Privacy notice' }));
  expect(screen.getByRole('heading', { name: 'Payments' })).toBeTruthy();
  expect(screen.getByText(/kept by the sign-in service/)).toBeTruthy();
});

it('clears the conversation count from the inbox and the bottom tab after reading', async () => {
  const services = createServices();
  expect((await services.auth.selectDemoUser(DEMO_PEOPLE.alex)).ok).toBe(true);
  open(paths.inbox());
  render(<App services={services} />);
  const nav = screen.getByRole('navigation');
  await within(nav).findByText('1');
  const main = () => within(screen.getByRole('main'));
  const row = await main().findByRole('link', { name: /Doris Huang.*1 unread/ });
  fireEvent.click(row);
  await screen.findByText('Is the 8th edition still available?');
  open(paths.inbox());
  await main().findByRole('link', { name: /Doris Huang/ });
  await waitFor(() => {
    expect(main().queryByText(/1 unread/)).toBeNull();
    expect(within(screen.getByRole('navigation')).queryByText('1')).toBeNull();
  });
});

it('shows a saved book, clears its notification badge on open, and removes the favorite', async () => {
  const services = createServices();
  expect((await services.auth.selectDemoUser(DEMO_PEOPLE.princess)).ok).toBe(true);
  await syncNotices(services);
  open(paths.bookDetail('stub-acc-4-doris'));
  render(<App services={services} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Add to favorites' }));
  await screen.findByRole('button', { name: 'Remove from favorites' });
  open('/favorites');
  await screen.findByRole('link', { name: /Financial Accounting with IFRS/ });

  open('/');
  fireEvent.click(await screen.findByLabelText('Notifications, 1 new'));
  await screen.findByText('A book you saved was sold');
  open('/');
  await waitFor(() => expect(screen.getByLabelText('Notifications')).toBeTruthy());
  expect(screen.queryByLabelText('Notifications, 1 new')).toBeNull();

  open('/favorites');
  fireEvent.click(await screen.findByRole('button', { name: 'Remove from favorites' }));
  await waitFor(() => expect(screen.queryByRole('link', { name: /Financial Accounting with IFRS/ })).toBeNull());
});

it('puts sold books after active books even when the service returns sold books first', async () => {
  const services = createServices();
  expect((await services.auth.selectDemoUser(DEMO_PEOPLE.doris)).ok).toBe(true);
  const own = await services.catalog.getOwnListings();
  if (!own.ok) throw new Error(own.error.message);
  const published = own.data.filter((listing) => listing.publicationStatus === 'published');
  const sold = published.find((listing) => listing.tradeStatus === 'sold');
  const active = published.find((listing) => listing.tradeStatus === 'available');
  if (!sold || !active) throw new Error('Expected sold and active fixtures');
  vi.spyOn(services.catalog, 'getOwnListings').mockResolvedValue({ ok: true, data: [sold, active] });
  open(paths.profile());
  render(<App services={services} />);
  const activeLink = await screen.findByRole('link', { name: new RegExp(active.title) });
  const soldLink = screen.getByRole('link', { name: new RegExp(sold.title) });
  expect(activeLink.compareDocumentPosition(soldLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
