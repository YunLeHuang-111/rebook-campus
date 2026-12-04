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

/** 密碼規則（2026-12-04）：8–72 字，至少一個英文字母與一個數字 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
/** 用驗證碼登入後，這段時間內可不輸入舊密碼重設（忘記密碼） */
export const CODE_LOGIN_RESET_MS = 10 * 60 * 1000;

/** 回傳英文錯誤訊息（畫面再翻譯）；沒問題回傳 null */
export function passwordProblem(pw: string): string | null {
  if (pw.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (pw.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Use at least one letter and one number.';
  return null;
}

const CODE_LOGIN_KEY = 'rebook.auth.codeLoginAt';
/** 記錄「剛用信箱驗證碼登入」（每個帳號分開，存在本機） */
export function markCodeLogin(userId: string): void {
  try {
    const m = JSON.parse(localStorage.getItem(CODE_LOGIN_KEY) ?? '{}') as Record<string, number>;
    m[userId] = Date.now();
    localStorage.setItem(CODE_LOGIN_KEY, JSON.stringify(m));
  } catch { /* ignore */ }
}
export function clearCodeLogin(userId: string): void {
  try {
    const m = JSON.parse(localStorage.getItem(CODE_LOGIN_KEY) ?? '{}') as Record<string, number>;
    delete m[userId];
    localStorage.setItem(CODE_LOGIN_KEY, JSON.stringify(m));
  } catch { /* ignore */ }
}
export function recentCodeLogin(userId: string): boolean {
  try {
    const t = (JSON.parse(localStorage.getItem(CODE_LOGIN_KEY) ?? '{}') as Record<string, number>)[userId];
    return typeof t === 'number' && Date.now() - t < CODE_LOGIN_RESET_MS;
  } catch { return false; }
}
