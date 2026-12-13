-- 브랜더 한국 랜딩: 상담 신청 DB
-- 일본 랜딩과 같은 Supabase 프로젝트에 실행해도 됩니다(테이블·버킷 이름이 kr_ 로 분리됨).
-- 관리자 목록(jp_admins)과 관리자 확인 함수(jp_is_admin)는 일본 랜딩과 함께 씁니다.
--  * 방문자(anon)는 아무것도 읽거나 쓸 수 없음. 저장은 서버(API Route)가 service_role 로 처리.
--  * 관리자만 열람 가능, 바꿀 수 있는 것은 「상태」와 「메모」뿐.
--  * 첨부 이미지는 비공개 버킷 kr-inquiry-uploads 에 저장, 관리자만 서명 URL로 열람.
-- 여러 번 실행해도 안전하도록 if not exists / or replace 사용.

create extension if not exists pgcrypto;

-- ---------- 관리자 (일본 랜딩과 공용, 이미 있으면 그대로 둠) ----------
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

-- ---------- 상담 신청 ----------
create table if not exists public.kr_inquiries (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  submission_key    text not null unique,                       -- 중복 전송 방지(브라우저가 만든 고유 키)

  -- 고객 정보
  name              text not null check (char_length(name) between 1 and 80),
  company           text check (company is null or char_length(company) <= 120),
  phone             text not null check (char_length(phone) between 9 and 30),
  email             text check (email is null or (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$')),
  kakao_id          text check (kakao_id is null or char_length(kakao_id) <= 60),
  instagram         text check (instagram is null or char_length(instagram) <= 60),

  -- 제작 내용
  production_type   text not null check (production_type in ('original', 'print', 'teamwear', 'undecided')),
  items             text[] not null default '{}',
  quantity          text check (quantity is null or quantity in ('lt20', '20-49', '50-99', '100-299', '300plus', 'undecided')),
  budget            text check (budget is null or budget in ('lt1m', '1m-3m', '3m-5m', '5m-10m', '10mplus', 'undecided')),
  desired_delivery  text check (desired_delivery is null or char_length(desired_delivery) <= 60),
  message           text check (message is null or char_length(message) <= 3000),
  attachments       jsonb not null default '[]'::jsonb,           -- [{path, name, type, size}]

  -- 유입 경로
  traffic_source    text,                                         -- 예: 메타광고 / 네이버 / 직접 방문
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
  ip_hash           text,                                         -- 연속 전송 제한용(IP 원문은 저장하지 않음)

  -- 동의
  privacy_consent   boolean not null check (privacy_consent),
  privacy_version   text not null,
  tracking_consent  boolean not null default false,

  -- 관리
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

create index if not exists kr_inquiries_created_idx on public.kr_inquiries (created_at desc);
create index if not exists kr_inquiries_status_idx on public.kr_inquiries (status, created_at desc);
create index if not exists kr_inquiries_type_idx on public.kr_inquiries (production_type, created_at desc);
create index if not exists kr_inquiries_ip_idx on public.kr_inquiries (ip_hash, created_at desc);
create index if not exists kr_inquiries_phone_idx on public.kr_inquiries (phone, created_at desc);

-- 관리자 수정: 수정자·시각을 자동 기록하고 상태·메모 외 변경은 거부
create or replace function public.kr_inquiries_before_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- 로그인 사용자가 없는 수정 = 서버(service_role)·SQL 편집기에서의 수정
  if auth.uid() is null then
    new.updated_at := now();
    return new;
  end if;
  if (to_jsonb(new) - array['status', 'admin_memo', 'updated_at', 'updated_by', 'status_updated_at'])
     is distinct from (to_jsonb(old) - array['status', 'admin_memo', 'updated_at', 'updated_by', 'status_updated_at']) then
    raise exception '상태와 메모 외에는 바꿀 수 없습니다';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  if new.status is distinct from old.status then
    new.status_updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists kr_inquiries_before_update on public.kr_inquiries;
create trigger kr_inquiries_before_update
  before update on public.kr_inquiries
  for each row execute function public.kr_inquiries_before_update();

-- ---------- 권한 / RLS ----------
alter table public.kr_inquiries enable row level security;
alter table public.jp_admins enable row level security;

revoke all on public.kr_inquiries from anon, authenticated;
revoke all on public.jp_admins from anon, authenticated;
grant select on public.kr_inquiries to authenticated;
grant update (status, admin_memo) on public.kr_inquiries to authenticated;
grant select on public.jp_admins to authenticated;
grant all on public.kr_inquiries, public.jp_admins to service_role;

drop policy if exists "kr admins read inquiries" on public.kr_inquiries;
create policy "kr admins read inquiries" on public.kr_inquiries
  for select to authenticated using (public.jp_is_admin());

drop policy if exists "kr admins update inquiries" on public.kr_inquiries;
create policy "kr admins update inquiries" on public.kr_inquiries
  for update to authenticated using (public.jp_is_admin()) with check (public.jp_is_admin());

do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'jp_admins' and policyname = 'jp admins read own admin row') then
    create policy "jp admins read own admin row" on public.jp_admins for select to authenticated using (user_id = auth.uid());
  end if;
end $$;

-- ---------- 첨부 이미지 저장소 (비공개) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kr-inquiry-uploads', 'kr-inquiry-uploads', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kr admins read uploads" on storage.objects;
create policy "kr admins read uploads" on storage.objects
  for select to authenticated using (bucket_id = 'kr-inquiry-uploads' and public.jp_is_admin());
-- insert / update / delete 정책은 만들지 않음(service_role 만 쓰기 가능)
