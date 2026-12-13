import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../App';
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
    history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}
async function click(name: string | RegExp) {
  const b = await screen.findByRole('button', { name });
  await waitFor(() => expect((b as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(b);
}
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('Edit profile is its own page; the password stays hidden and changing it needs the current one', async () => {
  const services = createServices();
  expect((await services.auth.selectDemoUser(DEMO_PEOPLE.doris)).ok).toBe(true);
  open('/profile');
  render(<App services={services} />);
  await click('Edit profile');
  await waitFor(() => expect(window.location.pathname).toBe('/profile/edit'));
  await screen.findByRole('heading', { name: 'Edit profile' });

  // 還沒設定：設定時不用原密碼
  await click('Set password');
  expect(screen.queryByLabelText('Current password')).toBeNull();
  const input = screen.getByLabelText('New password') as HTMLInputElement;
  expect(input.type).toBe('password');
  fill('New password', 'books2026');
  fill('Confirm new password', 'books2026');
  await click('Save password');
  await screen.findByText('Password updated.');
  expect(screen.getByLabelText('Password set (hidden)').textContent).toBe('••••••••');
  expect(document.body.textContent).not.toContain('books2026');

  // 修改：要先輸入原密碼，錯了不會改
  await click('Change password');
  fill('Current password', 'wrong9999');
  fill('New password', 'newpass2027');
  fill('Confirm new password', 'newpass2027');
  await click('Save password');
  await screen.findByText('Your current password is wrong.');
  fill('Current password', 'books2026');
  await click('Save password');
  await screen.findByText('Password updated.');

  // 名字存好回到我的頁面
  fill('Your name', 'Doris H.');
  await click('Save');
  await waitFor(() => expect(window.location.pathname).toBe('/profile'));
  await screen.findByText('Profile saved.');
  await screen.findByText('Doris H.');
});

it('the sign-in page offers password sign-in after a password is set', async () => {
  const services = createServices();
  const ch = await services.auth.beginVerification('demo.pw@g.nccu.edu.tw');
  if (!ch.ok) throw new Error(ch.error.message);
  await services.auth.verifyCode(ch.data.id, '123456');
  await services.auth.setPassword!('books2026');
  localStorage.setItem('rebook.stub4.currentUserId', '');
  localStorage.setItem('rebook.auth.lastPasswordEmail', 'demo.pw@g.nccu.edu.tw');
  open('/verify');
  render(<App services={services} />);
  expect((await screen.findByRole('button', { name: 'Password' })).getAttribute('aria-pressed')).toBe('true');
  expect((screen.getByLabelText('NCCU student email') as HTMLInputElement).value).toBe('demo.pw@g.nccu.edu.tw');
  fill('Password', 'wrong9999');
  await click('Sign in');
  await screen.findByText(/Wrong email or password/);
  fill('Password', 'books2026');
  await click('Sign in');
  await waitFor(() => expect(window.location.pathname).toBe('/'));
});

it('a seller edits a listed book from its page without republishing', async () => {
  const services = createServices();
  expect((await services.auth.selectDemoUser(DEMO_PEOPLE.doris)).ok).toBe(true);
  open('/books/stub-econ-8-doris');
  render(<App services={services} />);
  await click('Edit');
  await waitFor(() => expect(window.location.pathname).toBe('/sell/stub-econ-8-doris/edit'));
  await screen.findByRole('heading', { name: 'Edit listed book' });
  expect(screen.queryByRole('button', { name: 'Preview listing' })).toBeNull();
  expect((screen.getByLabelText(/^Book title/) as HTMLInputElement).disabled).toBe(true);
  expect((screen.getByLabelText(/^Edition/) as HTMLInputElement).disabled).toBe(true);
  expect((screen.getByLabelText('Author (optional)') as HTMLInputElement).disabled).toBe(true);
  fill(/Price \(NT\$\)/, '');
  await click('Save changes');
  await screen.findByText(/Fix 1 item before saving/);
  fill(/Price \(NT\$\)/, '850');
  await click('Save changes');
  await waitFor(() => expect(window.location.pathname).toBe('/books/stub-econ-8-doris'));
  await screen.findByText('Book details updated.');
  await screen.findByText(/850/);
  const l = await services.catalog.getListing('stub-econ-8-doris');
  expect(l.ok && [l.data.priceTwd, l.data.publicationStatus]).toEqual([850, 'published']);
});

it('a seller unlists a book from My profile and relists it', async () => {
  const services = createServices();
  expect((await services.auth.selectDemoUser(DEMO_PEOPLE.doris)).ok).toBe(true);
  open('/profile');
  render(<App services={services} />);
  await screen.findByRole('heading', { name: 'My listings' });
  fireEvent.click((await screen.findAllByRole('button', { name: /^Unlist$/ }))[0]);
  await click('Confirm unlist');
  await click(/^Unlisted \(1\)$/);
  await screen.findByText('Unlisted · only you can see it');
  const after = await services.catalog.search({ keyword: '' });
  expect(after.ok && after.data.every((l) => l.publicationStatus === 'published')).toBe(true);
  const own = await services.catalog.getOwnListings();
  const off = own.ok ? own.data.find((l) => l.publicationStatus === 'unlisted') : undefined;
  expect(off).toBeTruthy();
  await click('Relist');
  await waitFor(() => expect(screen.queryByText('Unlisted · only you can see it')).toBeNull());
  const r = await services.catalog.getListing(off!.id);
  expect(r.ok && r.data.publicationStatus).toBe('published');
});
