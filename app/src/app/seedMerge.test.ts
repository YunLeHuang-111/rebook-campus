import { describe, expect, it } from 'vitest';
import { mergeSeed } from './services';

describe('mergeSeed（示範資料改版）', () => {
  const seed = [{ id: 'stub-a', v: 'new' }, { id: 'more-b', v: 'new' }];

  it('換成新版示範資料，保留使用者自己建立的項目', () => {
    const current = [
      { id: 'stub-a', v: 'old' },
      { id: 'demo-old-only', v: 'old' }, // 舊版示範書：移除
      { id: 'listing-demo-acc14-a', v: 'old' }, // fixtures：移除
      { id: 'listing-3f2a9c1e-1111-4222-8333-444455556666', v: 'mine' }, // 使用者刊登：保留
    ];
    expect(mergeSeed(current, seed)).toEqual([
      { id: 'stub-a', v: 'new' },
      { id: 'more-b', v: 'new' },
      { id: 'listing-3f2a9c1e-1111-4222-8333-444455556666', v: 'mine' },
    ]);
  });

  it('沒有舊資料時就是新版示範資料', () => {
    expect(mergeSeed(null, seed)).toEqual(seed);
  });
});
