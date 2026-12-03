import type { VerifyEmailPageProps } from '../../contracts';
import { VerifyForm } from './VerifyForm';

export function VerifyEmailPage(props: VerifyEmailPageProps) {
  return <VerifyForm {...props} step="email" />;
}
