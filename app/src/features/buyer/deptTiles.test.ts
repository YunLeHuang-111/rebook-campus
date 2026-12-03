import { describe, expect, it } from 'vitest';
import { DEPARTMENTS } from '../../reference/nccu';
import { DEFAULT_TILE_DEPTS, DEPT_ICONS, DEPT_SHORT, pickDepartmentTiles } from './DeptIcons';
import { sortListings } from './BrowsePage';
import type { Listing } from '../../contracts';

describe('依科系瀏覽的圖示', () => {
  it('每個學系都有圖示與中英短名', () => {
    for (const d of DEPARTMENTS) {
      expect(DEPT_ICONS[d.id], d.id).toBeTruthy();
      expect(DEPT_SHORT[d.id]?.zh, d.id).toBeTruthy();
      expect(DEPT_SHORT[d.id]?.en, d.id).toBeTruthy();
    }
  });

  it('第一格是自己的科系，另外三格是其他科系且不重複', () => {
    for (let seed = 0; seed < 20; seed++) {
      let x = seed / 20;
      const tiles = pickDepartmentTiles('chinese', () => (x = (x * 9301 + 0.49297) % 1));
      expect(tiles[0]).toBe('chinese');
      expect(tiles).toHaveLength(4);
      expect(new Set(tiles).size).toBe(4);
    }
  });

  it('沒設定科系時用預設四格', () => {
    expect(pickDepartmentTiles(undefined)).toEqual(DEFAULT_TILE_DEPTS);
    expect(pickDepartmentTiles('not-a-dept')).toEqual(DEFAULT_TILE_DEPTS);
  });
});

it('依出售狀況排序：可購買、保留中、已售出，同狀態較新的在前', () => {
  const l = (id: string, tradeStatus: Listing['tradeStatus'], updatedAt: string) => ({ id, tradeStatus, updatedAt }) as Listing;
  const sorted = sortListings([l('s', 'sold', '2026-12-03'), l('r', 'reserved', '2026-12-01'), l('a1', 'available', '2026-12-01'), l('a2', 'available', '2026-12-02')], 'status');
  expect(sorted.map((x) => x.id)).toEqual(['a2', 'a1', 'r', 's']);
});
