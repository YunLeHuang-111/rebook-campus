import { useEffect, useState, type ReactNode } from 'react';
import { isVerified, type AuthService } from '../contracts';
import { LoadingState } from '../ui';
import { redirect } from './useLocation';

/**
 * 首頁入口：分享出去的網址（/）先檢查有沒有登入。
 * - 已登入（已驗證的政大帳號或示範帳號）→ 顯示首頁。
 * - 未登入（訪客／未驗證）→ 直接換到登入頁，登入後回首頁。
 * 用 replace 換網址，按「上一頁」不會在首頁與登入頁之間來回跳。
 */
export function HomeGate({ auth, children }: { auth: AuthService; children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'ok'>('loading');

  useEffect(() => {
    let alive = true;
    auth.getCurrentUser().then((r) => {
      if (!alive) return;
      if (r.ok && r.data && isVerified(r.data.verificationStatus)) setState('ok');
      else redirect('/verify?returnTo=%2F');
    });
    return () => { alive = false; };
  }, [auth]);

  return state === 'ok' ? <>{children}</> : <div className="proto-page"><LoadingState /></div>;
}
