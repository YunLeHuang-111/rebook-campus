import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createServices } from '../../app/services';
import { DEMO_PEOPLE } from '../../app/demoShelf';
import { setLang } from '../../i18n';
import { ListingFormPage } from './ListingFormPage';

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  setLang('en');
  vi.restoreAllMocks();
});

describe('ListingFormPage workflow', () => {
  it('debounces rapid edits into one owned draft and restores its content and step', async () => {
    const services = createServices();
    const navigate = vi.fn();
    const saveDraft = vi.spyOn(services.catalog, 'saveDraft');
    const page = render(<ListingFormPage services={services} navigate={navigate} />);

    const title = screen.getByLabelText(/^Book title \*$/);
    fireEvent.change(title, { target: { value: 'First title' } });
    fireEvent.change(title, { target: { value: 'Latest title' } });
    await screen.findByText('Draft saved automatically');

    await waitFor(async () => {
      const result = await services.catalog.getOwnListings();
      expect(result.ok && result.data).toHaveLength(1);
      expect(result.ok && result.data[0].title).toBe('Latest title');
    });
    expect(saveDraft).toHaveBeenCalledTimes(1);

    const target = navigate.mock.calls[0][0] as string;
    const draftId = decodeURIComponent(/^\/sell\/([^/]+)\/edit/.exec(target)?.[1] ?? '');
    expect(draftId).not.toBe('');
    page.unmount();

    render(<ListingFormPage services={services} navigate={navigate} draftId={draftId} search="?step=2" />);
    await screen.findByLabelText(/^Teacher \*$/);
    fireEvent.click(screen.getByRole('button', { name: /Book information/ }));
    await screen.findByLabelText(/^Book title \*$/);
    expect((screen.getByLabelText(/^Book title \*$/) as HTMLInputElement).value).toBe('Latest title');
    await services.auth.selectDemoUser(DEMO_PEOPLE.doris);
    expect(await services.catalog.getListing(draftId)).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });

  it('marks required book fields in both interface languages without marking optional fields', () => {
    setLang('zh-Hant');
    render(<ListingFormPage services={createServices()} navigate={vi.fn()} />);
    expect(screen.getByLabelText('書名 *')).toBeTruthy();
    expect(screen.getByLabelText('版次 *')).toBeTruthy();
    expect(screen.getByLabelText('作者（選填）')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: '刊登進度' })).toBeTruthy();
  });

  it('saves edits on departure without navigating back, and resumes from the Sell entry', async () => {
    const services = createServices();
    const navigate = vi.fn();
    const page = render(<ListingFormPage services={services} navigate={navigate} />);
    fireEvent.change(screen.getByLabelText(/^Book title \*$/), { target: { value: 'Before leaving' } });
    page.unmount();
    await waitFor(async () => {
      const result = await services.catalog.getOwnListings();
      expect(result.ok && result.data).toHaveLength(1);
    });
    expect(navigate).not.toHaveBeenCalled();

    const resumed = render(<ListingFormPage services={services} navigate={navigate} />);
    await waitFor(() => expect((screen.getByLabelText(/^Book title \*$/) as HTMLInputElement).value).toBe('Before leaving'));
    resumed.unmount();

    await services.auth.selectDemoUser(DEMO_PEOPLE.doris);
    render(<ListingFormPage services={services} navigate={navigate} />);
    await waitFor(() => expect((screen.getByLabelText(/^Book title \*$/) as HTMLInputElement).value).toBe(''));
  });

  it('does not create the previous account’s draft when the account switches before debounce', async () => {
    const services = createServices();
    render(<ListingFormPage services={services} navigate={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/^Book title \*$/), { target: { value: 'Private draft' } });
    await services.auth.selectDemoUser(DEMO_PEOPLE.doris);
    await screen.findByRole('alert');
    const listings = await services.catalog.getOwnListings();
    expect(listings.ok && listings.data.some((listing) => listing.title === 'Private draft')).toBe(false);
  });
});
