-- RLS / 권한 테스트. 실패하면 예외로 멈춤.
\set ON_ERROR_STOP 1
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin@brand-er.test'),
  ('00000000-0000-0000-0000-00000000b002', 'someone@example.test');
insert into public.jp_admins (user_id, email) values ('00000000-0000-0000-0000-00000000a001', 'admin@brand-er.test');

-- service_role (API) が保存
set role service_role;
select set_config('request.jwt.claim.role', 'service_role', false);
insert into public.kr_inquiries (submission_key, name, phone, production_type, items, quantity, budget, privacy_consent, privacy_version, utm_content, attachments)
values ('key-0001', '홍길동', '010-1234-5678', 'original', '{맨투맨}', '50-99', '1m-3m', true, '2026-12-13', 'ad_a',
        '[{"path":"2026/12/x.jpg","name":"x.jpg","type":"image/jpeg","size":100}]');
insert into storage.objects (bucket_id, name) values ('kr-inquiry-uploads', '2026/12/x.jpg');
reset role;

create or replace function pg_temp.expect_fail(sql text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'ok (denied): %', label; return; end;
  raise exception 'SHOULD HAVE FAILED: %', label;
end $$;

-- 1. 訪問者(anon)
set role anon;
select set_config('request.jwt.claim.role', 'anon', false), set_config('request.jwt.claim.sub', '', false);
select pg_temp.expect_fail('select * from public.kr_inquiries', 'anon select');
select pg_temp.expect_fail($q$insert into public.kr_inquiries (submission_key,name,phone,production_type,privacy_consent,privacy_version) values ('k2','a','010-1111-2222','print',true,'v')$q$, 'anon insert');
select pg_temp.expect_fail('select * from public.jp_admins', 'anon admins');
do $$ begin if (select count(*) from storage.objects where bucket_id = 'kr-inquiry-uploads') <> 0 then raise exception 'anon sees uploads'; end if; end $$;
reset role;

-- 2. ログイン済みだが管理者ではない
set role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', false), set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000b002', false);
do $$ begin
  if (select count(*) from public.kr_inquiries) <> 0 then raise exception 'non-admin sees inquiries'; end if;
  if (select count(*) from storage.objects where bucket_id = 'kr-inquiry-uploads') <> 0 then raise exception 'non-admin sees uploads'; end if;
  if public.jp_is_admin() then raise exception 'non-admin is admin'; end if;
end $$;
update public.kr_inquiries set status = 'closed';   -- RLS で 0 行
do $$ begin if exists (select 1 from public.kr_inquiries where status = 'closed') then raise exception 'x'; end if; end $$;
select pg_temp.expect_fail($q$insert into public.jp_admins (user_id,email) values ('00000000-0000-0000-0000-00000000b002','x')$q$, 'self promote');
select pg_temp.expect_fail($q$insert into public.kr_inquiries (submission_key,name,phone,production_type,privacy_consent,privacy_version) values ('k3','a','010-1111-2222','print',true,'v')$q$, 'auth insert');
reset role;
do $$ begin if (select status from public.kr_inquiries where submission_key='key-0001') <> 'new' then raise exception 'non-admin changed status'; end if; end $$;

-- 3. 管理者
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a001', false);
do $$ begin
  if (select count(*) from public.kr_inquiries) <> 1 then raise exception 'admin cannot read'; end if;
  if (select count(*) from storage.objects where bucket_id = 'kr-inquiry-uploads') <> 1 then raise exception 'admin cannot read uploads'; end if;
end $$;
update public.kr_inquiries set status = 'quoted', admin_memo = '견적 발송함' where submission_key = 'key-0001';
select pg_temp.expect_fail($q$update public.kr_inquiries set phone = '010-9999-9999'$q$, 'admin edit phone');
select pg_temp.expect_fail($q$delete from public.kr_inquiries$q$, 'admin delete');
select pg_temp.expect_fail($q$insert into storage.objects (bucket_id,name) values ('kr-inquiry-uploads','evil.jpg')$q$, 'admin upload');
reset role;
do $$ declare r record; begin
  select * into r from public.kr_inquiries where submission_key = 'key-0001';
  if r.status <> 'quoted' or r.admin_memo <> '견적 발송함' or r.updated_by <> '00000000-0000-0000-0000-00000000a001' or r.status_updated_at is null then
    raise exception 'admin update not recorded: %', row_to_json(r); end if;
end $$;

-- 4. 제약
select pg_temp.expect_fail($q$insert into public.kr_inquiries (submission_key,name,phone,production_type,privacy_consent,privacy_version) values ('key-0001','b','010-1111-2222','print',true,'v')$q$, 'duplicate submission_key');
select pg_temp.expect_fail($q$insert into public.kr_inquiries (submission_key,name,phone,production_type,privacy_consent,privacy_version) values ('k9','b','010-1111-2222','print',false,'v')$q$, 'no consent');
select pg_temp.expect_fail($q$insert into public.kr_inquiries (submission_key,name,production_type,privacy_consent,privacy_version) values ('k6','b','print',true,'v')$q$, 'no phone');
select pg_temp.expect_fail($q$insert into public.kr_inquiries (submission_key,name,phone,email,production_type,privacy_consent,privacy_version) values ('k8','b','010-1111-2222','not-an-email','print',true,'v')$q$, 'bad email');
select pg_temp.expect_fail($q$insert into public.kr_inquiries (submission_key,name,phone,production_type,privacy_consent,privacy_version,budget) values ('k7','b','010-1111-2222','print',true,'v','1억')$q$, 'bad budget');
insert into public.kr_inquiries (submission_key,name,phone,production_type,privacy_consent,privacy_version) values ('k5','이메일 없음','010-1111-2222','teamwear',true,'v');
do $$ begin if (select public from storage.buckets where id = 'kr-inquiry-uploads') then raise exception 'bucket is public'; end if; end $$;
select 'ALL RLS TESTS PASSED' as result;
