-- ReBook NCCU：共用資料（書、對話、訊息）
-- 在 Supabase Dashboard → SQL Editor 貼上整份執行一次。可以重複執行（已存在的會略過或更新規則）。
--
-- 規則（Row Level Security）：
-- - 只有登入的政大帳號（信箱 @g.nccu.edu.tw）能讀寫；未登入或其他信箱什麼都看不到。
-- - 書：大家看得到「已發布」的書；草稿只有賣家本人看得到。只能新增、修改自己的書。
-- - 對話：只有買賣雙方看得到；只有買家能開對話，而且書必須已發布、不能是自己的書。
-- - 訊息：只有對話雙方看得到；只能用自己的名義送出，最多 2000 字。
-- 不提供刪除。上架費是課堂模擬付款，伺服器不驗證付款（見 docs/engineering/SHARED_DATA.md）。

create or replace function public.rebook_is_nccu() returns boolean
language sql stable as $$
  select coalesce(lower(auth.jwt() ->> 'email') like '%@g.nccu.edu.tw', false)
$$;

-- ───────── 書 ─────────
create table if not exists public.rebook_listings (
  id text primary key,
  seller_id uuid not null,
  seller_name text not null default '' check (char_length(seller_name) <= 80),
  published boolean not null default false,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  check (data ->> 'id' = id),
  check (data ->> 'sellerId' = seller_id::text),
  check (published = (data ->> 'publicationStatus' = 'published')),
  check (octet_length(data::text) <= 1500000)
);
alter table public.rebook_listings enable row level security;

drop policy if exists "read published or own" on public.rebook_listings;
create policy "read published or own" on public.rebook_listings for select to authenticated
  using (public.rebook_is_nccu() and (published or seller_id = auth.uid()));

drop policy if exists "insert own" on public.rebook_listings;
create policy "insert own" on public.rebook_listings for insert to authenticated
  with check (public.rebook_is_nccu() and seller_id = auth.uid());

drop policy if exists "update own" on public.rebook_listings;
create policy "update own" on public.rebook_listings for update to authenticated
  using (public.rebook_is_nccu() and seller_id = auth.uid())
  with check (public.rebook_is_nccu() and seller_id = auth.uid());

-- ───────── 對話 ─────────
create table if not exists public.rebook_conversations (
  id text primary key,
  listing_id text not null references public.rebook_listings (id),
  buyer_id uuid not null,
  seller_id uuid not null,
  buyer_name text not null default '' check (char_length(buyer_name) <= 80),
  seller_name text not null default '' check (char_length(seller_name) <= 80),
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);
alter table public.rebook_conversations enable row level security;

drop policy if exists "read own conversations" on public.rebook_conversations;
create policy "read own conversations" on public.rebook_conversations for select to authenticated
  using (public.rebook_is_nccu() and auth.uid() in (buyer_id, seller_id));

drop policy if exists "buyer starts conversation" on public.rebook_conversations;
create policy "buyer starts conversation" on public.rebook_conversations for insert to authenticated
  with check (
    public.rebook_is_nccu() and buyer_id = auth.uid()
    and exists (
      select 1 from public.rebook_listings l
      where l.id = listing_id and l.published and l.seller_id = rebook_conversations.seller_id
    )
  );

-- ───────── 訊息 ─────────
create table if not exists public.rebook_messages (
  id text primary key,
  conversation_id text not null references public.rebook_conversations (id),
  sender_id uuid not null,
  text text not null check (char_length(btrim(text)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists rebook_messages_conversation on public.rebook_messages (conversation_id, created_at);
alter table public.rebook_messages enable row level security;

drop policy if exists "read messages in own conversations" on public.rebook_messages;
create policy "read messages in own conversations" on public.rebook_messages for select to authenticated
  using (
    public.rebook_is_nccu() and exists (
      select 1 from public.rebook_conversations c
      where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)
    )
  );

drop policy if exists "send as myself" on public.rebook_messages;
create policy "send as myself" on public.rebook_messages for insert to authenticated
  with check (
    public.rebook_is_nccu() and sender_id = auth.uid() and exists (
      select 1 from public.rebook_conversations c
      where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)
    )
  );

-- 匿名（未登入）一律不能存取
revoke all on public.rebook_listings, public.rebook_conversations, public.rebook_messages from anon;
grant select, insert, update on public.rebook_listings to authenticated;
grant select, insert on public.rebook_conversations, public.rebook_messages to authenticated;
