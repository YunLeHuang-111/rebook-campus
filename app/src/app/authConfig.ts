/**
 * 政大信箱驗證設定（4 號）。值來自 Vite 環境變數（app/.env.local，不進 git；範本見 app/.env.example）。
 *
 * - 有設定 VITE_SUPABASE_URL 與 VITE_SUPABASE_ANON_KEY → 真的寄驗證碼到 @g.nccu.edu.tw 信箱（Supabase Auth Email OTP）。
 * - 沒設定 → 退回課堂模擬（示範碼 123456，不寄信）。
 * anon／publishable key 本來就會出現在前端，可以公開；service_role key 絕對不能放進前端或 repo。
 */
const env = import.meta.env as Record<string, string | undefined>;

/** 只取專案網址（容許貼成 …supabase.co/rest/v1/ 之類的完整 API 路徑） */
export const SUPABASE_URL = (env.VITE_SUPABASE_URL?.trim() || '').replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, '');
export const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY?.trim() || '';

/** 'nccu'：真的寄信；'mock'：課堂模擬 */
export const AUTH_MODE: 'nccu' | 'mock' = SUPABASE_URL && SUPABASE_ANON_KEY ? 'nccu' : 'mock';

/** 允許的信箱網域（逗號分隔；預設只收 g.nccu.edu.tw（政大 Google 信箱；舊的 @nccu.edu.tw 收不到 Supabase 的信，2026-12-03 決定拿掉））。伺服器端另有 Supabase hook 再檢查一次。 */
export const NCCU_EMAIL_DOMAINS: readonly string[] = (env.VITE_NCCU_EMAIL_DOMAINS || 'g.nccu.edu.tw')
  .split(',').map((d) => d.trim().toLowerCase().replace(/^@/, '')).filter(Boolean);

/** 驗證碼有效時間（秒）。必須與 Supabase Dashboard「Email OTP Expiration」一致。 */
export const OTP_TTL_SECONDS = Number(env.VITE_OTP_TTL_SECONDS) > 0 ? Number(env.VITE_OTP_TTL_SECONDS) : 300;

export function isNccuEmail(email: string): boolean {
  const e = email.trim().toLowerCase();
  const at = e.lastIndexOf('@');
  if (at <= 0 || !/^[a-z0-9._%+-]+$/.test(e.slice(0, at))) return false;
  return NCCU_EMAIL_DOMAINS.includes(e.slice(at + 1));
}
