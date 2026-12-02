/**
 * 本機持久化 adapter（5 號維護）
 *
 * - 每個服務透過 createStorage(namespace) 取得自己的範圍，key 一律為 `rebook:v1:<namespace>:<key>`。
 *   各 feature 不得直接讀寫 localStorage，也不得使用別人的 namespace。
 * - seedIfMissing 只在 key 不存在時寫入示範資料，不覆寫使用者已改過的資料。
 * - resetNamespace 用於「重設示範資料」，只清除該 namespace。
 * - 無 localStorage（測試環境、隱私模式失敗）時退回記憶體儲存，並透過 isPersistent 告知 UI。
 *
 * 本機資料可被使用者自行修改，不提供任何安全保證。
 */

import { err, ok, type Result } from '../contracts';

export const STORAGE_PREFIX = 'rebook:v1';

/** 已知 namespace；新增時在此登記，避免撞名 */
export const STORAGE_NAMESPACES = {
  catalog: 'catalog', // 5
  chat: 'chat', // 5
  auth: 'auth', // 6
  billing: 'billing', // 6
  ui: 'ui', // 4
} as const;

export type StorageNamespace = (typeof STORAGE_NAMESPACES)[keyof typeof STORAGE_NAMESPACES];

/** 與 Web Storage 相容的最小介面，方便測試注入 */
export interface KeyValueBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

export interface ScopedStorage {
  readonly namespace: StorageNamespace;
  /** false 代表退回記憶體儲存，重新整理後資料會消失 */
  readonly isPersistent: boolean;
  /** key 不存在時回 ok(null)；JSON 毀損時回 STORAGE_ERROR，不默默當成空資料 */
  read<T>(key: string): Result<T | null>;
  write<T>(key: string, value: T): Result<void>;
  remove(key: string): Result<void>;
  /** key 不存在才寫入 factory()；回傳最終值與是否新寫入 */
  seedIfMissing<T>(key: string, factory: () => T): Result<{ value: T; seeded: boolean }>;
  /** 清除本 namespace 所有 key */
  resetNamespace(): Result<void>;
}

class MemoryBackend implements KeyValueBackend {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
}

function detectBackend(): { backend: KeyValueBackend; persistent: boolean } {
  try {
    const ls = (globalThis as { localStorage?: KeyValueBackend }).localStorage;
    if (ls) {
      const probe = `${STORAGE_PREFIX}:__probe__`;
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return { backend: ls, persistent: true };
    }
  } catch {
    // 隱私模式或被停用：退回記憶體
  }
  return { backend: new MemoryBackend(), persistent: false };
}

let shared: { backend: KeyValueBackend; persistent: boolean } | null = null;

function getShared() {
  if (!shared) shared = detectBackend();
  return shared;
}

/** 測試或 harness 用：建立獨立的記憶體 backend */
export function createMemoryBackend(): KeyValueBackend {
  return new MemoryBackend();
}

export function createStorage(
  namespace: StorageNamespace,
  options: { backend?: KeyValueBackend; persistent?: boolean } = {},
): ScopedStorage {
  const backend = options.backend ?? getShared().backend;
  const persistent = options.backend ? (options.persistent ?? false) : getShared().persistent;
  const base = `${STORAGE_PREFIX}:${namespace}:`;
  const fullKey = (key: string) => base + key;

  function read<T>(key: string): Result<T | null> {
    let raw: string | null;
    try {
      raw = backend.getItem(fullKey(key));
    } catch (e) {
      return err('STORAGE_ERROR', `無法讀取本機資料（${namespace}/${key}）：${describe(e)}`);
    }
    if (raw === null) return ok(null);
    try {
      return ok(JSON.parse(raw) as T);
    } catch {
      return err('STORAGE_ERROR', `本機資料格式毀損（${namespace}/${key}），可使用「重設示範資料」。`);
    }
  }

  function write<T>(key: string, value: T): Result<void> {
    try {
      backend.setItem(fullKey(key), JSON.stringify(value));
      return ok(undefined);
    } catch (e) {
      return err('STORAGE_ERROR', `無法儲存本機資料，可能超過瀏覽器容量（${namespace}/${key}）：${describe(e)}`);
    }
  }

  function remove(key: string): Result<void> {
    try {
      backend.removeItem(fullKey(key));
      return ok(undefined);
    } catch (e) {
      return err('STORAGE_ERROR', `無法刪除本機資料（${namespace}/${key}）：${describe(e)}`);
    }
  }

  function seedIfMissing<T>(key: string, factory: () => T): Result<{ value: T; seeded: boolean }> {
    const existing = read<T>(key);
    if (!existing.ok) return existing;
    if (existing.data !== null) return ok({ value: existing.data, seeded: false });
    const value = factory();
    const written = write(key, value);
    if (!written.ok) return written;
    return ok({ value, seeded: true });
  }

  function resetNamespace(): Result<void> {
    try {
      const keys: string[] = [];
      for (let i = 0; i < backend.length; i++) {
        const k = backend.key(i);
        if (k && k.startsWith(base)) keys.push(k);
      }
      keys.forEach((k) => backend.removeItem(k));
      return ok(undefined);
    } catch (e) {
      return err('STORAGE_ERROR', `無法重設本機資料（${namespace}）：${describe(e)}`);
    }
  }

  return { namespace, isPersistent: persistent, read, write, remove, seedIfMissing, resetNamespace };
}

function describe(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
