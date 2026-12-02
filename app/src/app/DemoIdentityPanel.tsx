import { useEffect, useState } from 'react';
import type { AuthService, User } from '../contracts';
import { Badge, Button, Card, SelectField, VERIFICATION_LABEL } from '../ui';
import { resetAllDemoData } from './services';

interface Props {
  auth: AuthService;
  users: User[];
  onChanged: () => void;
  navigate: (path: string) => void;
}

/**
 * 示範身分切換（stub 模式專用）。契約有 auth.selectDemoUser；使用者清單暫取 stub fixtures。
 * 6 號的 auth 合併後，此面板改由 6 號頁面提供或改用 6 號匯出的示範身分清單。
 */
export function DemoIdentityPanel({ auth, users, onChanged, navigate }: Props) {
  const [current, setCurrent] = useState<User | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    auth.getCurrentUser().then((r) => { if (alive && r.ok) setCurrent(r.data); });
    return () => { alive = false; };
  }, [auth]);

  async function choose(id: string) {
    setBusy(true);
    setError(undefined);
    const r = await auth.selectDemoUser(id);
    setBusy(false);
    if (!r.ok) { setError(r.error.message); return; }
    setCurrent(r.data);
    onChanged();
  }

  return (
    <Card tone="field" as="section" aria-label="Demo identity">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={{ fontSize: 13, fontWeight: 600 }}>Demo identity (same browser only)</p>
        <SelectField
          label="Act as"
          value={current?.id ?? ''}
          onChange={choose}
          disabled={busy}
          error={error}
          options={users.map((u) => ({ value: u.id, label: `${u.displayName} — ${VERIFICATION_LABEL[u.verificationStatus]}` }))}
        />
        <Button variant="secondary" icon="mail" onClick={() => navigate('/verify')}>Try sign-up flow (Figma 01 → 02)</Button>
        <Button variant="text" onClick={() => {
          if (window.confirm('Reset all demo drafts, chats and identity in this browser?')) { void resetAllDemoData().then(() => window.location.assign('/')); }
        }}>Reset demo data</Button>
        {current && (
          <Badge tone={current.verificationStatus === 'demoVerified' ? 'success' : 'warning'} icon="shield">
            {current.displayName}: {VERIFICATION_LABEL[current.verificationStatus]}
          </Badge>
        )}
      </div>
    </Card>
  );
}
