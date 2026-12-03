import { useEffect, useState } from 'react';
import { isVerified, type VerifyResultPageProps, type User } from '../../contracts';
import { Badge, Button, Icon, LoadingState, VERIFICATION_LABEL } from '../../ui';
import { t } from '../../i18n';

/** 驗證結果（6 號 VerifyResultPage 的原型）。成功後先做個人化（首次），再回原本的站內頁面。 */
export function VerifyResultPage({ services, navigate, returnTo, hasPreferences }: VerifyResultPageProps & { hasPreferences: boolean }) {
  const [me, setMe] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    services.auth.getCurrentUser().then((r) => { if (alive) setMe(r.ok ? r.data : null); });
    return () => { alive = false; };
  }, [services]);

  if (me === undefined) return <div className="proto-page"><LoadingState /></div>;
  const verified = isVerified(me?.verificationStatus);
  const next = returnTo ?? '/';
  const prefsPath = `/onboarding/preferences${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`;

  return (
    <div className="proto-page proto-success">
      <span className="proto-success__icon"><Icon name={verified ? 'check' : 'alert'} size={36} color={verified ? undefined : 'var(--color-danger)'} /></span>
      <h1>{t(verified ? 'You’re verified!' : 'Not verified yet')}</h1>
      {me && <Badge tone={verified ? 'success' : 'warning'} icon="shield">{VERIFICATION_LABEL[me.verificationStatus]}</Badge>}
      <p className="proto-sub">{t(verified ? (me?.verificationStatus === 'nccuVerified' ? 'Your NCCU email is verified. You can now chat with sellers and list books.' : 'You can now chat with sellers and list books. This is a classroom demo verification, not an official NCCU check.') : 'Go back to request a verification code.')}</p>
      {verified ? (
        hasPreferences ? (
          <Button fullWidth onClick={() => navigate(next)}>Continue</Button>
        ) : (
          <>
            <Button fullWidth onClick={() => navigate(prefsPath)}>Set up your bookshelf</Button>
            <Button fullWidth variant="secondary" onClick={() => navigate(next)}>Skip for now</Button>
          </>
        )
      ) : (
        <Button fullWidth onClick={() => navigate(`/verify${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`)}>Back to verification</Button>
      )}
    </div>
  );
}
