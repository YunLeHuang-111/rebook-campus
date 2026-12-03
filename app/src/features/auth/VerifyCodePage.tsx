import type { VerifyCodePageProps } from '../../contracts';
import { VerifyForm } from './VerifyForm';

export function VerifyCodePage(props: VerifyCodePageProps & { challengeId: string | null }) {
  return <VerifyForm {...props} step="code" />;
}
