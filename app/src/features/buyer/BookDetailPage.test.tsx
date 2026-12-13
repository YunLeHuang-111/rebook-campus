import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Services } from '../../contracts';
import { createServices } from '../../app/services';
import { DEMO_PEOPLE } from '../../app/demoShelf';
import { BookDetailPage } from './BookDetailPage';

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

async function setup(listingId: string, userId?: string) {
  const services: Services = createServices();
  if (userId) await services.auth.selectDemoUser(userId);
  const navigate = vi.fn();
  render(<BookDetailPage services={services} navigate={navigate} listingId={listingId} />);
  await screen.findByRole('heading', { level: 2, name: /Foundation|Financial|Business/ });
  return { services, navigate };
}

describe('BookDetailPage contact rules', () => {
  it('unverified buyer is sent to /verify with in-app returnTo', async () => {
    const { navigate } = await setup('stub-econ-8-doris'); // default user is unverified Wayne Huang
    fireEvent.click(screen.getByRole('button', { name: /verify to chat/i }));
    expect(navigate).toHaveBeenCalledWith('/verify?returnTo=%2Fbooks%2Fstub-econ-8-doris');
  });

  it('verified buyer opens one conversation even on double click', async () => {
    const { services, navigate } = await setup('stub-econ-9-alex', DEMO_PEOPLE.princess);
    const spy = vi.spyOn(services.chat, 'getOrCreateConversation');
    const btn = screen.getByRole('button', { name: /chat with seller/i });
    fireEvent.click(btn);
    fireEvent.click(btn);
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^\/messages\//)));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('sold listing does not offer a new chat', async () => {
    await setup('stub-acc-4-doris', DEMO_PEOPLE.princess);
    expect((screen.getByRole('button', { name: /sold · new chats closed/i }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByText(/Sold/).length).toBeGreaterThan(0);
  });

  it('reserved listing can be asked but shows a holding notice', async () => {
    await setup('stub-econ-8-alex', DEMO_PEOPLE.princess);
    expect(screen.getByText(/holding this book/i)).toBeTruthy();
    expect((screen.getByRole('button', { name: /ask the seller anyway/i }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('own listing shows buyer chats and management, never a new chat with yourself', async () => {
    const { navigate } = await setup('stub-econ-8-doris', DEMO_PEOPLE.doris);
    fireEvent.click(screen.getByRole('button', { name: /view buyer chat/i }));
    expect(navigate).toHaveBeenCalledWith('/messages?filter=selling');
    expect(screen.queryByRole('button', { name: /chat with seller/i })).toBeNull();
  });

  it('trade light sits at the left of the summary with text, and partial chapters show Unknown', async () => {
    await setup('stub-econ-8-alex', DEMO_PEOPLE.princess);
    const summary = screen.getByRole('region', { name: 'Summary' });
    expect(summary.firstElementChild?.getAttribute('data-trade-status')).toBe('reserved');
    expect(summary.textContent).toMatch(/Reserved/);
    expect(screen.getAllByText(/Not fully disclosed/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Unknown — may have/).length).toBe(7);
  });

  it('shows the data-based condition summary first and keeps full chapter details keyboard-expandable', async () => {
    await setup('stub-econ-8-doris', DEMO_PEOPLE.princess);
    expect(screen.getByRole('region', { name: 'Condition summary' }).textContent).toMatch(/3 of 10 chapters marked/i);
    expect(screen.getByText(/Ch\. 3: some highlighting/i)).toBeTruthy();
    const details = screen.getByText('View chapter details (10)').closest('details');
    expect(details?.open).toBe(false);
    fireEvent.click(screen.getByText('View chapter details (10)'));
    expect(details?.open).toBe(true);
    expect(screen.getByText('Ch. 1')).toBeTruthy();
  });

  it('missing listing shows not found', async () => {
    const services = createServices();
    render(<BookDetailPage services={services} navigate={vi.fn()} listingId="nope" />);
    expect(await screen.findByText('Listing not found')).toBeTruthy();
  });
});

describe('demo people (Figma names)', () => {
  it('seller name shows the Figma example name, not an id', async () => {
    await setup('stub-econ-8-doris', DEMO_PEOPLE.princess);
    expect(screen.getAllByText(/Doris Huang/).length).toBeGreaterThan(0);
  });
});
