import { useEffect, useState } from 'react';
import { isVerified, type AuthService, type User } from '../contracts';
import { Badge, Button, Card, SelectField, VERIFICATION_LABEL } from '../ui';
import { getNccuAuth, resetAllDemoData } from './services';
import { t, tr } from '../i18n';

interface Props {
  auth: AuthService;
  users: User[];
  onChanged: () => void;
  navigate: (path: string) => void;
}

/**
 * 示範身分切換。契約有 auth.selectDemoUser；清單為 Figma 範例人物，真實驗證模式下另列「本人」政大帳號，可切回或登出。
 * 6 號的 auth 合併後，此面板改由 6 號頁面提供或改用 6 號匯出的示範身分清單。
 */
export function DemoIdentityPanel({ auth, users, onChanged, navigate }: Props) {
  const [current, setCurrent] = useState<User | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  /** 已用政大信箱登入的本人帳號（真實驗證模式才有） */
  const [nccuUser, setNccuUser] = useState<User | null>(null);
  const nccu = getNccuAuth();

  useEffect(() => {
    let alive = true;
    auth.getCurrentUser().then((r) => { if (alive && r.ok) setCurrent(r.data); });
    nccu?.getNccuUser().then((u) => { if (alive) setNccuUser(u); });
    return () => { alive = false; };
  }, [auth, nccu]);

  const options = [
    ...(nccuUser ? [{ value: nccuUser.id, label: `${nccuUser.displayName} ${t('(you)')} — ${VERIFICATION_LABEL[nccuUser.verificationStatus]}` }] : []),
    ...users.filter((u) => u.id !== nccuUser?.id).map((u) => ({ value: u.id, label: `${u.displayName} — ${VERIFICATION_LABEL[u.verificationStatus]}` })),
  ];

  async function choose(id: string) {
    setBusy(true);
    setError(undefined);
    const r = await auth.selectDemoUser(id);
    setBusy(false);
    if (!r.ok) { setError(tr(r.error.message)); return; }
    setCurrent(r.data);
    onChanged();
  }

  return (
    <Card tone="field" as="section" aria-label={t('Demo identity')}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={{ fontSize: 13, fontWeight: 600 }}>{t('Demo identity (same browser only)')}</p>
        <SelectField
          label="Act as"
          value={current?.id ?? ''}
          onChange={choose}
          disabled={busy}
          error={error}
          options={options}
        />
        <Button variant="secondary" icon="mail" onClick={() => navigate('/verify')}>
          {t(nccu ? 'Sign in with NCCU email' : 'Try the sign-up flow')}
        </Button>
        {nccuUser && (
          <Button variant="text" onClick={() => { void nccu?.signOutNccu().then(() => window.location.assign('/')); }}>{t('Sign out {email}', { email: nccuUser.email })}</Button>
        )}
        <Button variant="text" onClick={() => {
          if (window.confirm(t('Reset all demo drafts, chats and identity in this browser?'))) { void resetAllDemoData().then(() => window.location.assign('/')); }
        }}>Reset demo data</Button>
        {current && (
          <Badge tone={isVerified(current.verificationStatus) ? 'success' : 'warning'} icon="shield">
            {current.displayName}: {VERIFICATION_LABEL[current.verificationStatus]}
          </Badge>
        )}
      </div>
    </Card>
  );
}
