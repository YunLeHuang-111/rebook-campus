import { useEffect, useState, type ReactNode } from 'react';
import { isVerified, type AuthService } from '../contracts';
import { EmptyState, LoadingState, PageHeader } from '../ui';

interface Props {
  auth: AuthService;
  navigate: (path: string) => void;
  /** 驗證完回到哪裡（站內路徑） */
  returnTo: string;
  title: string;
  children: ReactNode;
}

/**
 * 真實驗證模式（Supabase）才用：刊登前要先用政大信箱登入（QA-003）。
 * 原因：Supabase 帳號是新的使用者 ID；未驗證時存的草稿會留在示範訪客身上，驗證後就看不到。
 * 課堂模擬模式不需要：示範驗證會沿用同一個訪客 ID。
 * 服務層另有同樣的檢查（app/services.ts），這裡只負責清楚的畫面。
 */
export function RequireSignIn({ auth, navigate, returnTo, title, children }: Props) {
  const [state, setState] = useState<'loading' | 'ok' | 'blocked'>('loading');

  useEffect(() => {
    let alive = true;
    auth.getCurrentUser().then((r) => {
      if (alive) setState(r.ok && r.data && isVerified(r.data.verificationStatus) ? 'ok' : 'blocked');
    });
    return () => { alive = false; };
  }, [auth]);

  if (state === 'ok') return <>{children}</>;
  return (
    <div className="proto-page">
      <PageHeader title={title} variant="large" />
      {state === 'loading' ? <LoadingState /> : (
        <EmptyState
          icon="shield"
          title="Sign in to sell"
          description="Verify your NCCU Google email first, so your drafts stay with your account."
          actionLabel="Sign in with NCCU email"
          onAction={() => navigate(`/verify?returnTo=${encodeURIComponent(returnTo)}`)}
        />
      )}
    </div>
  );
}
