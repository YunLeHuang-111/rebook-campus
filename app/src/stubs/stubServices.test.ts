import { afterEach, describe, expect, it } from 'vitest';
import { createStubServices } from './stubServices';

afterEach(() => localStorage.clear());

async function as(userId: string) {
  const s = createStubServices();
  await s.auth.selectDemoUser(userId);
  return s;
}

describe('stub services follow contract guard rules', () => {
  it('drafts persist, bump revision, reject stale revision, and never appear in search', async () => {
    const s = await as('stub-user-doris');
    const d = await s.catalog.saveDraft({ title: 'My draft', edition: '1st edition' });
    if (!d.ok) throw new Error(d.error.message);
    expect(d.data.publicationStatus).toBe('draft');
    const d2 = await s.catalog.saveDraft({ id: d.data.id, title: 'My draft v2' }, d.data.revision);
    expect(d2.ok && d2.data.revision).toBe(2);
    const stale = await s.catalog.saveDraft({ id: d.data.id, title: 'stale' }, 1);
    expect(!stale.ok && stale.error.code).toBe('CONFLICT');
    const reloaded = createStubServices(); // same browser storage
    expect((await reloaded.catalog.getOwnListings()).ok).toBe(true);
    const found = await s.catalog.search({ keyword: 'My draft' });
    expect(found.ok && found.data).toEqual([]);
  });

  it('trade status: only owner, sold is final', async () => {
    const other = await as('stub-user-princess');
    expect((await other.catalog.setTradeStatus('stub-econ-8-doris', 'reserved')).ok).toBe(false);
    const s = await as('stub-user-doris');
    expect((await s.catalog.setTradeStatus('stub-econ-8-doris', 'reserved')).ok).toBe(true);
    expect((await s.catalog.setTradeStatus('stub-econ-8-doris', 'available')).ok).toBe(true);
    expect((await s.catalog.setTradeStatus('stub-econ-8-doris', 'sold')).ok).toBe(true);
    const back = await s.catalog.setTradeStatus('stub-econ-8-doris', 'available');
    expect(!back.ok && back.error.code).toBe('CONFLICT');
  });

  it('messages: trimmed, non-empty, ≤2000, verified members only', async () => {
    const s = await as('stub-user-princess');
    const c = 'stub-conv-princess-doris';
    expect((await s.chat.sendMessage(c, '   ')).ok).toBe(false);
    expect((await s.chat.sendMessage(c, 'x'.repeat(2001))).ok).toBe(false);
    const m = await s.chat.sendMessage(c, '  hello  ');
    expect(m.ok && m.data.text).toBe('hello');
    const outsider = await as('stub-user-alex');
    expect((await outsider.chat.listMessages(c)).ok).toBe(false);
    const unverified = await as('stub-user-wayne');
    const r = await unverified.chat.sendMessage(c, 'hi');
    expect(!r.ok && r.error.code).toBe('UNVERIFIED');
  });
});
