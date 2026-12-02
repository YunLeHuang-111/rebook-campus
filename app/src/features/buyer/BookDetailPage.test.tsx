import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FIXTURE_IDS } from '../../fixtures';
import { createServices } from '../../app/services';
import { BookDetailPage } from './BookDetailPage';

const L = FIXTURE_IDS.listings;
const U = FIXTURE_IDS.users;

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

/** 5 號正式 catalog／chat ＋ 4 號暫代 auth（jsdom localStorage，每個測試清空） */
async function setup(listingId: string, userId?: string) {
  const services = createServices();
  if (userId) await services.auth.selectDemoUser(userId);
  const navigate = vi.fn();
  render(<BookDetailPage services={services} navigate={navigate} listingId={listingId} />);
  await screen.findByRole('heading', { level: 2, name: /示範教材/ });
  return { services, navigate };
}

describe('BookDetailPage contact rules (with 5 號 services)', () => {
  it('unverified visitor is sent to /verify with in-app returnTo', async () => {
    const { navigate } = await setup(L.accounting14SellerA); // default identity: unverified guest
    fireEvent.click(screen.getByRole('button', { name: /verify to chat/i }));
    expect(navigate).toHaveBeenCalledWith(`/verify?returnTo=%2Fbooks%2F${L.accounting14SellerA}`);
  });

  it('verified buyer opens one conversation even on double click', async () => {
    const { services, navigate } = await setup(L.micro5SellerA, U.buyer);
    const spy = vi.spyOn(services.chat, 'getOrCreateConversation');
    const btn = screen.getByRole('button', { name: /chat with seller/i });
    fireEvent.click(btn);
    fireEvent.click(btn);
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^\/messages\//)));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('sold listing does not offer a new chat', async () => {
    await setup(L.accounting13SellerB, U.sellerA);
    expect((screen.getByRole('button', { name: /sold · new chats closed/i }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByText(/Sold/).length).toBeGreaterThan(0);
  });

  it('reserved listing can be asked but shows a holding notice', async () => {
    await setup(L.accounting14SellerB, U.sellerA);
    expect(screen.getByText(/holding this book/i)).toBeTruthy();
    expect((screen.getByRole('button', { name: /ask the seller anyway/i }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('existing conversation is reopened, not duplicated', async () => {
    await setup(L.accounting14SellerB, U.buyer);
    expect(screen.getByRole('button', { name: /open existing chat|continue/i })).toBeTruthy();
  });

  it('own listing shows buyer chats and management, never a new chat with yourself', async () => {
    const { navigate } = await setup(L.accounting14SellerA, U.sellerA);
    fireEvent.click(screen.getByRole('button', { name: /view buyer chat/i }));
    expect(navigate).toHaveBeenCalledWith('/messages?filter=selling');
    expect(screen.queryByRole('button', { name: /chat with seller/i })).toBeNull();
  });

  it('trade light sits at the left of the summary with text, and partial chapters show Unknown', async () => {
    await setup(L.accounting14SellerB, U.sellerA);
    const summary = screen.getByRole('region', { name: 'Summary' });
    expect(summary.firstElementChild?.getAttribute('data-trade-status')).toBe('reserved');
    expect(summary.textContent).toMatch(/Reserved/);
    expect(screen.getAllByText(/Not fully disclosed/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Unknown — may have/).length).toBe(7);
  });

  it('seller name comes from the identity directory, not a listing field', async () => {
    await setup(L.accounting14SellerA, U.buyer);
    expect(screen.getAllByText(/示範賣家 阿哲/).length).toBeGreaterThan(0);
  });

  it('drafts of other sellers are not found (5 號 getListing rule)', async () => {
    const services = createServices();
    render(<BookDetailPage services={services} navigate={vi.fn()} listingId={L.pendingSellerB} />);
    expect(await screen.findByText('Listing not found')).toBeTruthy();
  });
});
