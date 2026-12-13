import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../App';
import { createServices } from '../../app/services';
import { DEMO_PEOPLE } from '../../app/demoShelf';
import { paths, type Result } from '../../contracts';

vi.mock('../../app/authConfig', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../app/authConfig')>(),
  AUTH_MODE: 'mock',
}));

function data<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.data;
}

async function click(name: string | RegExp) {
  const button = await screen.findByRole('button', { name });
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(button);
}

function fill(label: string | RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

/** 模擬刷卡表單：只用測試卡號 */
async function payWithCard(number: string) {
  await screen.findByLabelText('Card number');
  fill('Name on card', 'Test Student');
  fill('Card number', number);
  fill('Expiry (MM/YY)', '12/99');
  fill('Security code', '123');
  fill('Address', 'No. 64, Sec. 2, Zhinan Rd.');
  fill('City', 'Taipei');
  fill('Postal code', '116');
  await click(/^Pay .* \(simulated\)$/);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
});

it('resumes an unverified draft, retries mock checkout and publication, then searches, chats and updates trade status', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: () => {} });
  const services = createServices();
  const show = (path: string) => {
    act(() => {
      history.replaceState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
  };
  const search = { teacherName: 'QA Teacher', courseName: 'QA Course', academicYear: 115, semester: 'first', edition: '8' } as const;
  show(paths.sell());
  let view = render(<App services={services} />);
  await screen.findByLabelText(/Book title/);
  await click('Continue to courses');
  expect(window.location.pathname).toBe(paths.sell());

  fill(/Book title/, 'QA Chapter Textbook');
  fill(/Edition/, '8');
  fill(/Price/, '250');
  fill(/Author \(optional\)/, 'QA author');
  fill('Description (optional)', 'First preview description');
  await click('Continue to courses');
  await screen.findByLabelText(/^Teacher \*$/);
  fill(/^Teacher \*$/, 'QA Teacher');
  fill(/^Course \*$/, 'QA Course');
  fill(/^Academic year \(ROC\) \*$/, '115');
  fill(/^Semester \*$/, 'first');
  await click('Continue to chapter condition');
  await screen.findByLabelText('How much will you describe?');
  const editorPath = window.location.pathname + window.location.search;
  view.unmount();
  view = render(<App services={services} />);
  await screen.findByLabelText('How much will you describe?');
  expect(screen.getByRole('navigation', { name: 'Listing progress' }).querySelector('[aria-current="step"]')?.textContent).toContain('3');
  show('/profile');
  await screen.findByRole('heading', { name: 'My profile' });
  show(editorPath);
  await screen.findByLabelText('How much will you describe?');
  fill(/How much will you describe/, 'partial');
  await click('Add chapter');
  fill('Chapter no. *', '3');
  fill('Highlighting', 'some');
  fireEvent.click(screen.getByLabelText('No known defects'));
  await click('Preview listing');
  await screen.findByRole('button', { name: 'Verify to continue' });
  expect(screen.getByText('First preview description')).toBeTruthy();
  expect(screen.getByText('QA author')).toBeTruthy();
  expect(data(await services.billing.listOwnOrders())).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: /Book information/ }));
  await screen.findByLabelText('Description (optional)');
  fill('Description (optional)', 'Updated preview description');
  await click('Continue to courses');
  await screen.findByLabelText(/^Teacher \*$/);
  await click('Continue to chapter condition');
  await screen.findByLabelText('How much will you describe?');
  await click('Preview listing');
  await screen.findByRole('button', { name: 'Verify to continue' });
  expect(screen.getByText('Updated preview description')).toBeTruthy();
  const preview = window.location.pathname;
  const draft = data(await services.catalog.getOwnListings()).find((item) => item.title === 'QA Chapter Textbook')!;
  expect(draft.chapterConditions[0].chapterNumber).toBe(3);
  expect(await services.catalog.submitForPayment(draft.id, draft.revision)).toMatchObject({ error: { code: 'UNVERIFIED' } });
  expect(await services.billing.createOrder(draft.id)).toMatchObject({ error: { code: 'UNVERIFIED' } });

  await click('Verify to continue');
  fill('NCCU student email', 'demo.qa@g.nccu.edu.tw');
  await click('Send code');
  await screen.findByLabelText('Digit 1');
  view.unmount();
  view = render(<App services={services} />);
  fireEvent.paste(screen.getByLabelText('Digit 1'), { clipboardData: { getData: () => '000000' } });
  await click('Verify & continue');
  await screen.findByText(/4 tries left/);
  fireEvent.paste(screen.getByLabelText('Digit 1'), { clipboardData: { getData: () => '123456' } });
  await click('Verify & continue');
  // 驗證完信箱 → 設定密碼（之後用密碼登入）
  await screen.findByRole('heading', { name: 'Set your password' });
  fill('New password', 'short');
  await click('Save password & continue');
  await screen.findByText('Use at least 8 characters.');
  fill('New password', 'books2026');
  fill('Confirm new password', 'books2026');
  await click('Save password & continue');
  await click('Skip for now');
  expect(window.location.pathname).toBe(preview);
  await click('Continue to listing fee');
  await screen.findByRole('button', { name: /Continue to checkout/ });
  const [first, second] = await Promise.all([
    services.billing.createOrder(draft.id),
    services.billing.createOrder(draft.id),
  ]);
  expect(data(first).id).toBe(data(second).id);
  const edited = data(await services.catalog.saveDraft({ ...draft, description: 'Updated preview' }, draft.revision));
  expect(edited.revision).toBe(draft.revision + 1);
  expect(await services.billing.simulatePayment(data(first).id, 'success')).toMatchObject({ error: { code: 'CONFLICT' } });
  data(await services.catalog.submitForPayment(edited.id, edited.revision));
  show(preview);
  await click('Go to listing fee');
  await click(/Continue to checkout/);
  await click('Cancel payment');
  await screen.findByText('Payment cancelled');
  await click('Return to listing fee');
  await click(/Continue to checkout/);
  // 非測試卡號：表單擋下，不會送出付款
  const tries = vi.spyOn(services.billing, 'simulatePayment');
  await click(/^Pay .* \(simulated\)$/);
  for (const field of ['Name on card', 'Card number', 'Expiry (MM/YY)', 'Security code', 'Address', 'City', 'Postal code']) {
    expect(screen.getByLabelText(field).getAttribute('aria-invalid')).toBe('true');
  }
  expect(tries).not.toHaveBeenCalled();
  await payWithCard('5555 5555 5555 4444');
  await screen.findByText(/only accepts the test card numbers/);
  expect(tries).not.toHaveBeenCalled();
  tries.mockRestore();
  await payWithCard('4000 0000 0000 0002');
  await screen.findByText('Payment failed');
  expect(data(await services.catalog.search(search))).toHaveLength(0);
  await click('Return to listing fee');
  await click(/Continue to checkout/);

  const publish = vi.spyOn(services.catalog, 'publishPaidDraft');
  publish.mockResolvedValueOnce({ ok: false, error: { code: 'STORAGE_ERROR', message: 'QA simulated write failure' } });
  const simulate = vi.spyOn(services.billing, 'simulatePayment');
  await payWithCard('4242 4242 4242 4242');
  await screen.findByText('Paid · publication pending');
  for (const storage of [localStorage, sessionStorage]) {
    const stored = Object.entries(storage).flat().join(' ');
    expect(stored).not.toMatch(/4242\s?4242\s?4242\s?4242|4000\s?0000\s?0000\s?0002|5555\s?5555\s?5555\s?4444/);
    expect(stored).not.toContain('No. 64, Sec. 2, Zhinan Rd.');
    expect(stored).not.toContain('Test Student');
  }
  view.unmount();
  render(<App services={services} />);
  await click('Retry publication');
  await screen.findByRole('button', { name: 'View listing' });
  expect(simulate).toHaveBeenCalledTimes(1);
  expect(publish).toHaveBeenCalledTimes(2);
  expect(data(await services.catalog.search(search)).map((listing) => listing.id)).toEqual([draft.id]);
  const paid = data(await services.billing.listOwnOrders()).find((order) => order.status === 'succeeded')!;
  expect(data(await services.billing.simulatePayment(paid.id, 'failure')).status).toBe('succeeded');

  data(await services.auth.selectDemoUser(DEMO_PEOPLE.doris));
  expect(data(await services.billing.listOwnOrders())).toHaveLength(0);
  expect((await services.billing.getOrder(paid.id)).ok).toBe(false);
  show(paths.bookDetail(draft.id));
  await screen.findByRole('heading', { name: 'QA Chapter Textbook' });
  await click('Chat with seller');
  const messageInput = await screen.findByPlaceholderText('Write a message…');
  fireEvent.change(messageInput, { target: { value: 'Is this book still available?' } });
  await click('Send');
  await screen.findByText('Is this book still available?');
  expect(data(await services.catalog.getListing(draft.id)).tradeStatus).toBe('available');

  data(await services.auth.selectDemoUser(draft.sellerId));
  show(paths.profile());
  await click('Mark reserved');
  await click('Mark available');
  await click('Mark sold');
  await click('Confirm sold (final)');
  await screen.findByText('Sold is final in this MVP.');
  expect(data(await services.catalog.getListing(draft.id)).tradeStatus).toBe('sold');
}, 60000);
