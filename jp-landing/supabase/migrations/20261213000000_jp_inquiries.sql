-- BRAND-ER 日本ランディング: 問い合わせ DB (新規 Supabase プロジェクト用)
-- 方針
--  * 訪問者(anon)は何も読めない・書けない。問い合わせの保存はサーバー(API Route)が service_role で行う。
--  * 管理者(jp_admins に登録された auth ユーザー)だけが閲覧でき、変更できるのは「対応状況」と「メモ」のみ。
--  * 添付画像は非公開バケット jp-inquiry-uploads に保存し、管理者だけが署名付きURLで閲覧できる。
-- 再実行しても安全なように if not exists / or replace を使う。

create extension if not exists pgcrypto;

-- ---------- 管理者 ----------
create table if not exists public.jp_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

create or replace function public.jp_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.jp_admins where user_id = auth.uid());
$$;
revoke all on function public.jp_is_admin() from public;
grant execute on function public.jp_is_admin() to authenticated, service_role;

-- ---------- 問い合わせ ----------
create table if not exists public.jp_inquiries (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  submission_key    text not null unique,                       -- 二重送信防止(クライアント生成の一意キー)

  -- お客様情報
  name              text not null check (char_length(name) between 1 and 80),
  company           text check (company is null or char_length(company) <= 120),
  email             text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  phone             text check (phone is null or char_length(phone) <= 30),
  line_id           text check (line_id is null or char_length(line_id) <= 60),
  instagram         text check (instagram is null or char_length(instagram) <= 60),

  -- 制作内容
  production_type   text not null check (production_type in ('original', 'print', 'teamwear', 'undecided')),
  items             text[] not null default '{}',
  quantity          text check (quantity is null or quantity in ('lt20', '20-49', '50-99', '100-299', '300plus', 'undecided')),
  budget            text check (budget is null or budget in ('lt50k', '50k-100k', '100k-300k', '300k-500k', '500kplus', 'undecided')),
  desired_delivery  text check (desired_delivery is null or char_length(desired_delivery) <= 60),
  message           text check (message is null or char_length(message) <= 3000),
  attachments       jsonb not null default '[]'::jsonb,           -- [{path, name, type, size}]

  -- 流入経路
  traffic_source    text,                                         -- 例: Meta広告 / Instagram / Google / 直接
  utm_source        text,
  utm_medium        text,
  utm_campaign      text,
  utm_content       text,
  utm_term          text,
  fbclid            text,
  fbp               text,
  fbc               text,
  landing_url       text,
  referrer          text,
  user_agent        text,
  ip_hash           text,                                         -- 連投制限用(生IPは保存しない)

  -- 同意
  privacy_consent   boolean not null check (privacy_consent),
  privacy_version   text not null,
  tracking_consent  boolean not null default false,

  -- 管理
  status            text not null default 'new'
                    check (status in ('new', 'contacted', 'in_progress', 'quoted', 'contracted', 'closed')),
  admin_memo        text check (admin_memo is null or char_length(admin_memo) <= 5000),
  status_updated_at timestamptz,
  updated_at        timestamptz not null default now(),
  updated_by        uuid references auth.users(id) on delete set null,
  is_test           boolean not null default false,
  capi_sent_at      timestamptz,
  notified_at       timestamptz
);

create index if not exists jp_inquiries_created_idx on public.jp_inquiries (created_at desc);
create index if not exists jp_inquiries_status_idx on public.jp_inquiries (status, created_at desc);
create index if not exists jp_inquiries_type_idx on public.jp_inquiries (production_type, created_at desc);
create index if not exists jp_inquiries_ip_idx on public.jp_inquiries (ip_hash, created_at desc);
create index if not exists jp_inquiries_email_idx on public.jp_inquiries (lower(email));

-- 管理者の更新: 更新者・日時を自動記録し、状況・メモ以外の変更を拒否する
create or replace function public.jp_inquiries_before_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- ログインユーザーがいない更新 = サーバー(service_role)・SQL エディタからの更新
  if auth.uid() is null then
    new.updated_at := now();
    return new;
  end if;
  if (to_jsonb(new) - array['status', 'admin_memo', 'updated_at', 'updated_by', 'status_updated_at'])
     is distinct from (to_jsonb(old) - array['status', 'admin_memo', 'updated_at', 'updated_by', 'status_updated_at']) then
    raise exception '対応状況とメモ以外は変更できません';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  if new.status is distinct from old.status then
    new.status_updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists jp_inquiries_before_update on public.jp_inquiries;
create trigger jp_inquiries_before_update
  before update on public.jp_inquiries
  for each row execute function public.jp_inquiries_before_update();

-- ---------- 権限 / RLS ----------
alter table public.jp_inquiries enable row level security;
alter table public.jp_admins enable row level security;

revoke all on public.jp_inquiries from anon, authenticated;
revoke all on public.jp_admins from anon, authenticated;
grant select on public.jp_inquiries to authenticated;
grant update (status, admin_memo) on public.jp_inquiries to authenticated;
grant select on public.jp_admins to authenticated;
grant all on public.jp_inquiries, public.jp_admins to service_role;

drop policy if exists "jp admins read inquiries" on public.jp_inquiries;
create policy "jp admins read inquiries" on public.jp_inquiries
  for select to authenticated using (public.jp_is_admin());

drop policy if exists "jp admins update inquiries" on public.jp_inquiries;
create policy "jp admins update inquiries" on public.jp_inquiries
  for update to authenticated using (public.jp_is_admin()) with check (public.jp_is_admin());

drop policy if exists "jp admins read own admin row" on public.jp_admins;
create policy "jp admins read own admin row" on public.jp_admins
  for select to authenticated using (user_id = auth.uid());

-- ---------- 添付画像ストレージ (非公開) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('jp-inquiry-uploads', 'jp-inquiry-uploads', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "jp admins read uploads" on storage.objects;
create policy "jp admins read uploads" on storage.objects
  for select to authenticated using (bucket_id = 'jp-inquiry-uploads' and public.jp_is_admin());
-- insert / update / delete のポリシーは作らない(service_role のみ書き込み可)
