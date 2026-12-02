import { useEffect, useState } from 'react';
import { isVerified, type PageDeps, type User } from '../contracts';
import { Badge, Button, Icon, LoadingState, VERIFICATION_LABEL } from '../ui';
import { PrototypeBanner } from './common';

export interface VerifyResultPrototypeProps extends PageDeps { returnTo?: string; hasPreferences: boolean }

/** 驗證結果（6 號 VerifyResultPage 的原型）。成功後先做個人化（首次），再回原本的站內頁面。 */
export function VerifyResultPrototype({ services, navigate, returnTo, hasPreferences }: VerifyResultPrototypeProps) {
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
      <PrototypeBanner owner={6} feature="features/auth · VerifyResultPage" />
      <span className="proto-success__icon"><Icon name={verified ? 'check' : 'alert'} size={36} color={verified ? undefined : 'var(--color-danger)'} /></span>
      <h1>{verified ? 'You’re verified!' : 'Not verified yet'}</h1>
      {me && <Badge tone={verified ? 'success' : 'warning'} icon="shield">{me.displayName === 'New student' ? me.email : me.displayName} · {VERIFICATION_LABEL[me.verificationStatus]}</Badge>}
      <p className="proto-sub">{verified ? (me?.verificationStatus === 'nccuVerified' ? 'Your NCCU email is verified. You can now chat with sellers and list books.' : 'You can now chat with sellers and list books. This is a classroom demo verification, not an official NCCU check.') : 'Go back and enter the demo code.'}</p>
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
