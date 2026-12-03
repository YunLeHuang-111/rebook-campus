import type { AuthService } from '../contracts';
import { PageHeader } from '../ui';
import { t } from '../i18n';
import { listDemoUsers } from '../services/auth';
import { DemoIdentityPanel } from './DemoIdentityPanel';

interface Props {
  auth: AuthService;
  navigate: (path: string) => void;
  onChanged: () => void;
}

/**
 * 展示用頁面（4 號，2026-12-03）：切換示範帳號、重設示範資料。
 * 網站上沒有任何連結指向這裡（展示畫面要和實際使用一樣），由展示者直接輸入 /demo 開啟。
 * 示範帳號只存在這個瀏覽器，不是真的政大帳號；真實使用者用政大 Google 信箱登入。
 */
export function DemoPage({ auth, navigate, onChanged }: Props) {
  return (
    <div className="proto-page">
      <PageHeader title="Demo accounts" onBack={() => navigate('/')} backLabel="Back to home" />
      <p className="proto-hint">{t('For presentations. Pick an account to use the app as that person in this browser. These accounts are fictional and only exist in this browser.')}</p>
      <DemoIdentityPanel auth={auth} users={listDemoUsers()} onChanged={() => { onChanged(); navigate('/'); }} navigate={navigate} />
    </div>
  );
}
