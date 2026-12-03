import { cleanup, render, screen, waitFor } from '@testing-library/react';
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
  history.replaceState(null, '', '/');
});

afterEach(() => {
  cleanup();
  setLang('en');
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
  history.replaceState(null, '', '/');
});

it('sends a signed-out visitor from the shared link to sign-in, without a back-button loop', async () => {
  const before = history.length;
  render(<App services={createServices()} />);
  await waitFor(() => expect(location.pathname).toBe('/verify'));
  expect(new URLSearchParams(location.search).get('returnTo')).toBe('/');
  expect(history.length).toBe(before); // replaced, not pushed
  expect(await screen.findByRole('textbox')).toBeTruthy();
});

it('opens Home for a signed-in (verified) user', async () => {
  const services = createServices();
  expect((await services.auth.selectDemoUser(DEMO_PEOPLE.doris)).ok).toBe(true);
  render(<App services={services} />);
  await screen.findByLabelText(/Notifications/);
  expect(location.pathname).toBe('/');
});
