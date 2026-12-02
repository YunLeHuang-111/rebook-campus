-- ReBook NCCU：只允許政大信箱註冊（Supabase「Before User Created」Auth Hook）
-- 用法：Supabase Dashboard → SQL Editor 貼上執行 → Authentication → Hooks →
--       「Before User Created」選 Postgres，函式選 public.hook_restrict_signup_to_nccu。
-- 前端也會檢查；這裡是伺服器端的最後一道關卡，有人繞過前端直接呼叫 API 也會被擋。
-- 若要多允許其他網域，在 allowed 陣列加入（並同步設定前端的 VITE_NCCU_EMAIL_DOMAINS）。

create or replace function public.hook_restrict_signup_to_nccu(event jsonb)
returns jsonb
language plpgsql
as $$
declare
  email text := lower(coalesce(event->'user'->>'email', ''));
  domain text := split_part(email, '@', 2);
  allowed text[] := array['nccu.edu.tw', 'g.nccu.edu.tw'];
begin
  if email = '' or domain = '' or not (domain = any(allowed)) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'Only NCCU email (@nccu.edu.tw or @g.nccu.edu.tw) can sign up.'
      )
    );
  end if;
  return '{}'::jsonb;
end;
$$;

grant execute on function public.hook_restrict_signup_to_nccu to supabase_auth_admin;
revoke execute on function public.hook_restrict_signup_to_nccu from authenticated, anon, public;
