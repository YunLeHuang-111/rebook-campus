import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { DraftInput } from '../contracts';
import { App } from '../App';
import { createServices } from './services';
import { DEMO_PEOPLE } from './demoShelf';

// QA-003：真實驗證模式（Supabase）下，未驗證不能存草稿。假網址不會真的連線（沒有 session 時不發請求）。
vi.mock('./authConfig', async (importOriginal) => ({
  ...await importOriginal<typeof import('./authConfig')>(),
  AUTH_MODE: 'nccu',
  SUPABASE_URL: 'https://rebook-test.invalid',
  SUPABASE_ANON_KEY: 'test-anon-key',
}));

afterEach(() => { cleanup(); localStorage.clear(); });

const draft = (): DraftInput => ({
  title: 'Statistics (demo)', author: 'Demo Author', edition: '3rd edition', priceTwd: 300, description: '', coverUrl: null,
  courseUses: [{ teacherName: 'Demo Teacher', courseName: 'Statistics', academicYear: 115, semester: 'first', sourceNote: '' }],
  chapterConditions: [], chapterDisclosure: 'unknown', totalChapters: null, defects: [], noKnownDefects: true,
});

it('real mode: an unverified visitor cannot save a draft (it would be lost after NCCU sign-in)', async () => {
  const services = createServices();
  await services.auth.selectDemoUser(DEMO_PEOPLE.wayne);
  const r = await services.catalog.saveDraft(draft());
  expect(!r.ok && r.error.code).toBe('UNVERIFIED');

  await services.auth.selectDemoUser(DEMO_PEOPLE.doris); // demo-verified identity still works for the class demo
  const ok = await services.catalog.saveDraft(draft());
  expect(ok.ok).toBe(true);
});

it('real mode: /sell asks an unverified visitor to sign in first', async () => {
  const services = createServices();
  await services.auth.selectDemoUser(DEMO_PEOPLE.wayne);
  window.history.pushState({}, '', '/sell');
  render(<App services={services} />);
  expect(await screen.findByText('Sign in to sell')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Sign in with NCCU email' })).toBeTruthy();
});
