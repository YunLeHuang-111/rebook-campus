export const NCCU_EMAIL_DOMAIN = 'g.nccu.edu.tw';
export const RESEND_SECONDS = 60;
export const MAX_ATTEMPTS = 5;
export const DISPLAY_NAME_MAX = 40;
export const NEW_ACCOUNT_NAME = 'New student';

export function isVerificationEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const [local, domain, extra] = normalized.split('@');
  return normalized.length <= 254
    && extra === undefined
    && domain === NCCU_EMAIL_DOMAIN
    && /^[a-z0-9._%+-]+$/.test(local);
}
