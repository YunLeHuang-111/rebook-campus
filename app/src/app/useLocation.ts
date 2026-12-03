import { useCallback, useEffect, useState } from 'react';

/** history.state shape written by App.navigate — lets pages know whether "back" stays in-app. */
export interface RbHistoryState { rbIndex: number }

function current(): string {
  return window.location.pathname + window.location.search;
}

export function useLocationPath(): [string, (path: string) => void] {
  const [path, setPath] = useState(current);

  useEffect(() => {
    if (!(window.history.state && typeof window.history.state.rbIndex === 'number')) {
      window.history.replaceState({ rbIndex: 0 } satisfies RbHistoryState, '');
    }
    const onPop = () => setPath(current());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: string) => {
    // 只允許站內路徑；外部網址一律忽略（契約：不使用任意外部 URL）。
    if (!next.startsWith('/') || next.startsWith('//')) {
      console.warn('[navigate] ignored non-internal path', next);
      return;
    }
    if (next === current()) return;
    const prev = (window.history.state as RbHistoryState | null)?.rbIndex ?? 0;
    window.history.pushState({ rbIndex: prev + 1 } satisfies RbHistoryState, '', next);
    setPath(current());
    window.scrollTo(0, 0);
  }, []);

  return [path, navigate];
}

/** 換掉目前網址（不新增上一頁紀錄），用在自動轉址；App 透過 popstate 更新畫面 */
export function redirect(next: string): void {
  if (!next.startsWith('/') || next.startsWith('//')) return;
  const state = (window.history.state as RbHistoryState | null) ?? { rbIndex: 0 };
  window.history.replaceState(state, '', next);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
