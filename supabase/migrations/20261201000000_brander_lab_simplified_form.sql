-- BRAND-ER LAB 신청서 간소화 (비파괴적: 기존 신청 · 동의 이력 · 참고 이미지는 그대로 둔다)
--
-- 바뀌는 점
--  * 신청 단계에서는 기본 정보(이름 · 연락처 · 이메일 · 인스타그램 아이디) + [필수] 개인정보 수집 · 이용 동의만 받는다.
--    의류 종류 · 디자인 설명 · 참고 이미지 · 제작 목적(상세) · 향후 추가 생산 의향 · 촬영 참여 여부는 선정 후 개별 상담에서 정하고,
--    촬영은 촬영 전 개별 동의서(lab_filming_agreements)로 받는다.
--  * 프로젝트 참여 동의 · 릴스 촬영 동의 · 홍보 활용 동의는 신청서에서 받지 않는다(현재 버전 없음).
--    과거 신청의 동의 이력은 그대로 남고, 관리자는 그 항목의 철회 · 재동의를 마지막 버전 문구로 계속 기록할 수 있다.
--  * 그래서 garment_types · design_description 의 NOT NULL 을 풀고 CHECK 를 'null 이거나 기존 규칙'으로 완화한다.
--    (기존 행은 더 엄격한 규칙을 이미 통과했으므로 그대로 유효하다. 열은 지우지 않는다 — 과거 신청 내용 보존)
--  * 접수 함수 lab_create_application 이 위 항목을 더 이상 요구 · 저장하지 않는다(참고 이미지 경로도 받지 않는다).
--  * 개인정보 수집 항목이 바뀌어 동의 문구 버전을 2026-12-01.v1 로 올린다(이전 버전 행은 보관).
--  * 관리자 목록 · CSV 는 의류 종류가 비어 있는 새 신청도 빈 배열로 내려준다.

-- ---------------------------------------------------------------------------
-- 1. 신청서 컬럼 · 제약 완화
-- ---------------------------------------------------------------------------

alter table public.lab_applications
  alter column garment_types drop not null,
  alter column design_description drop not null;

alter table public.lab_applications drop constraint if exists lab_applications_garment_types_check;
alter table public.lab_applications add constraint lab_applications_garment_types_check check (
  garment_types is null or (
    cardinality(garment_types) between 1 and 9
    and garment_types <@ array['short_sleeve_tee', 'long_sleeve_tee', 'sweatshirt', 'hoodie', 'hood_zipup', 'shirt', 'pants', 'outer', 'other']::text[]));

alter table public.lab_applications drop constraint if exists lab_applications_garment_other_check;
alter table public.lab_applications add constraint lab_applications_garment_other_check check (
  (coalesce('other' = any(garment_types), false) and garment_type_other is not null and char_length(btrim(garment_type_other)) between 1 and 50)
  or (not coalesce('other' = any(garment_types), false) and garment_type_other is null));

alter table public.lab_applications drop constraint if exists lab_applications_design_check;
alter table public.lab_applications add constraint lab_applications_design_check check (
  design_description is null or char_length(btrim(design_description)) between 10 and 2000);

comment on column public.lab_applications.garment_types is '희망 의류 종류. 2026-12-01 이후 신청은 받지 않아 비어 있다(선정 후 개별 상담).';
comment on column public.lab_applications.design_description is '디자인 설명. 2026-12-01 이후 신청은 받지 않아 비어 있다(선정 후 개별 상담).';
comment on column public.lab_applications.purpose is '제작 목적: personal | gift | brand_launch | team | content | other (2026-11-22 ~ 2026-11-30 신청만 있음)';
comment on column public.lab_applications.future_production is '향후 추가 생산 의향: yes | considering | no (2026-12-01 이전 신청만 있음)';
comment on column public.lab_applications.image_paths is 'storage 버킷 lab-applications 안의 경로(비공개). 2026-12-01 이전 신청만 있음. 관리자만 서명 URL 로 열람.';

-- ---------------------------------------------------------------------------
-- 2. 동의 문구 새 버전 (이전 버전은 보관, is_current 만 내림)
-- ---------------------------------------------------------------------------

update public.lab_consent_documents set is_current = false where is_current and version <> '2026-12-01.v1';

insert into public.lab_consent_documents (consent_key, version, title, body, is_required, is_current) values
  ('privacy', '2026-12-01.v1', '개인정보 수집 및 이용 동의',
   '신청 접수, 참여자 선정 및 연락을 위해 필요한 개인정보의 수집·이용에 동의합니다.',
   true, true)
on conflict (consent_key, version) do nothing;

-- ---------------------------------------------------------------------------
-- 3. 접수 함수: 기본 정보 · 개인정보 동의만 받는다
-- ---------------------------------------------------------------------------

-- p_payload: { submissionKey, applicantName, phone, email, instagramId, consents: [{ key: 'privacy', version, agreed }] }
-- (이전 화면이 함께 보내던 garmentTypes · designDescription · purpose · filmingAvailability 등은 무시한다. 시그니처는 권한 유지를 위해 그대로 둔다.)
create or replace function public.lab_create_application(
  p_payload jsonb,
  p_image_paths text[] default '{}'::text[],
  p_ip_hash text default null,
  p_user_agent text default null,
  p_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key uuid;
  v_existing public.lab_applications%rowtype;
  v_phone text := nullif(btrim(coalesce(p_payload->>'phone', '')), '');
  v_id uuid;
  v_no text;
  v_created timestamptz;
  v_doc record;
  v_consent jsonb;
  v_consent_count integer;
begin
  begin
    v_key := (p_payload->>'submissionKey')::uuid;
  exception when others then
    raise exception 'LAB_INVALID: 신청서 식별값이 올바르지 않습니다.';
  end;
  if v_key is null then
    raise exception 'LAB_INVALID: 신청서 식별값이 올바르지 않습니다.';
  end if;
  if p_user_id is null then
    raise exception 'LAB_LOGIN_REQUIRED: 로그인한 회원만 신청할 수 있습니다.';
  end if;

  -- 같은 신청서를 다시 보낸 경우(더블 클릭 · 네트워크 재시도) 기존 접수 결과를 돌려준다.
  select * into v_existing from public.lab_applications where submission_key = v_key and user_id = p_user_id;
  if found then
    return jsonb_build_object('id', v_existing.id, 'application_no', v_existing.application_no,
      'created_at', v_existing.created_at, 'duplicate', true);
  end if;

  -- 동시에 들어온 같은 연락처 신청이 중복 검사를 함께 통과하지 않도록 연락처 단위로 직렬화한다.
  perform pg_advisory_xact_lock(hashtext('lab_application_phone:' || coalesce(v_phone, '')));

  if p_ip_hash is not null and (
    select count(*) from public.lab_applications
    where ip_hash = p_ip_hash and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'LAB_RATE_LIMITED: 짧은 시간에 신청이 많이 접수되었습니다. 잠시 후 다시 시도해주세요.';
  end if;

  if v_phone is not null and exists (
    select 1 from public.lab_applications
    where phone = v_phone and created_at > now() - interval '24 hours'
  ) then
    raise exception 'LAB_DUPLICATE: 이 연락처로 오늘 이미 신청이 접수되었습니다. 신청 내용을 바꾸고 싶으시면 고객센터로 문의해주세요.';
  end if;

  if jsonb_typeof(p_payload->'consents') is distinct from 'array' then
    raise exception 'LAB_CONSENT: 동의 정보가 올바르지 않습니다.';
  end if;
  select count(*) into v_consent_count from jsonb_array_elements(p_payload->'consents');
  if v_consent_count <> (select count(*) from public.lab_consent_documents where is_current) then
    raise exception 'LAB_CONSENT: 동의 항목이 변경되었습니다. 페이지를 새로고침한 뒤 다시 신청해주세요.';
  end if;
  for v_doc in select * from public.lab_consent_documents where is_current loop
    v_consent := null;
    select c.value into v_consent from jsonb_array_elements(p_payload->'consents') as c(value) where c.value->>'key' = v_doc.consent_key limit 1;
    if v_consent is null or v_consent->>'version' is distinct from v_doc.version or jsonb_typeof(v_consent->'agreed') is distinct from 'boolean' then
      raise exception 'LAB_CONSENT: 동의 문구가 변경되었습니다. 페이지를 새로고침한 뒤 다시 신청해주세요.';
    end if;
    if v_doc.is_required and not (v_consent->>'agreed')::boolean then
      raise exception 'LAB_CONSENT: [필수] %에 동의해주세요.', v_doc.title;
    end if;
  end loop;

  if nullif(btrim(coalesce(p_payload->>'applicantName', '')), '') is null then
    raise exception 'LAB_INVALID: 이름을 입력해주세요.';
  end if;
  if v_phone is null then
    raise exception 'LAB_INVALID: 연락받으실 휴대폰 번호를 입력해주세요.';
  end if;
  if nullif(btrim(coalesce(p_payload->>'email', '')), '') is null then
    raise exception 'LAB_INVALID: 이메일 주소를 입력해주세요.';
  end if;
  -- 인스타그램 아이디 필수는 트리거 lab_applications_require_instagram 이, 형식은 CHECK 가 검사한다.

  v_no := 'LAB-' || to_char(now() at time zone 'Asia/Seoul', 'YYMMDD') || '-' || lpad(nextval('public.lab_application_no_seq')::text, 5, '0');

  begin
    insert into public.lab_applications (
      application_no, submission_key, user_id, applicant_name, phone, email, instagram_id,
      ip_hash, user_agent, retention_until
    ) values (
      v_no, v_key, p_user_id,
      btrim(p_payload->>'applicantName'),
      v_phone,
      lower(btrim(p_payload->>'email')),
      nullif(lower(btrim(coalesce(p_payload->>'instagramId', ''))), ''),
      p_ip_hash,
      left(p_user_agent, 500),
      now() + interval '1 year'
    )
    returning id, created_at into v_id, v_created;
  exception
    when check_violation or not_null_violation then
      raise exception 'LAB_INVALID: 입력값을 다시 확인해주세요. (%)', sqlerrm;
    when unique_violation then
      -- 같은 submission_key 가 동시에 두 번 들어온 경우
      select * into v_existing from public.lab_applications where submission_key = v_key and user_id = p_user_id;
      if found then
        return jsonb_build_object('id', v_existing.id, 'application_no', v_existing.application_no,
          'created_at', v_existing.created_at, 'duplicate', true);
      end if;
      raise;
  end;

  insert into public.lab_consent_records (application_id, consent_key, consent_version, agreed, action, source)
  select v_id, d.consent_key, d.version, (c.value->>'agreed')::boolean, 'initial', 'applicant_web'
  from public.lab_consent_documents d
  join jsonb_array_elements(p_payload->'consents') as c(value) on c.value->>'key' = d.consent_key
  where d.is_current;

  perform public._lab_event(v_id, 'submitted', null, 'received', null);

  return jsonb_build_object('id', v_id, 'application_no', v_no, 'created_at', v_created, 'duplicate', false);
end;
$$;

revoke all on function public.lab_create_application(jsonb, text[], text, text, uuid) from public, anon, authenticated;
grant execute on function public.lab_create_application(jsonb, text[], text, text, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 4. 관리자 동의 기록: 현재 버전이 없는 항목(참여 · 촬영 · 홍보)은 마지막 버전 문구로 기록한다
-- ---------------------------------------------------------------------------

-- 신청자가 연락처로 요청한 동의 철회 · 재동의를 기록한다. 철회는 사유(요청 경로 등)가 필수.
create or replace function public.admin_record_lab_consent(p_id uuid, p_consent_key text, p_agreed boolean, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := public._admin_require('lab.manage');
  v_no text;
  v_doc public.lab_consent_documents%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select application_no into v_no from public.lab_applications where id = p_id for update;
  if not found then
    raise exception '신청 정보를 찾을 수 없습니다.';
  end if;
  select * into v_doc from public.lab_consent_documents where consent_key = p_consent_key
  order by is_current desc, effective_at desc, created_at desc limit 1;
  if not found then
    raise exception '동의 항목을 찾을 수 없습니다.';
  end if;
  if p_agreed is null then
    raise exception '동의 또는 철회를 선택해주세요.';
  end if;
  if v_note is null then
    raise exception '요청 경로와 내용을 메모로 남겨주세요. (예: 2026-11-21 고객센터 전화 요청)';
  end if;

  insert into public.lab_consent_records (application_id, consent_key, consent_version, agreed, action, source, recorded_by, note)
  values (p_id, v_doc.consent_key, v_doc.version, p_agreed, case when p_agreed then 're_agree' else 'withdraw' end, 'admin_recorded', v_actor, v_note);

  perform public._lab_event(p_id, 'consent_recorded', null, null,
    v_doc.title || ' ' || case when p_agreed then '재동의' else '철회' end || ' · ' || v_note);
  perform public._admin_log('lab_application.consent', 'lab_application', p_id::text, v_no, null,
    jsonb_build_object('consent_key', p_consent_key, 'agreed', p_agreed), v_note, '{}'::jsonb);

  return public._lab_consent_state(p_id);
end;
$$;

revoke all on function public.admin_record_lab_consent(uuid, text, boolean, text) from public, anon;
grant execute on function public.admin_record_lab_consent(uuid, text, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. 관리자 목록 · CSV: 의류 종류가 없는 새 신청도 빈 배열로 (상세는 to_jsonb(row) 라 null 그대로)
--    목록의 '전체' 건수가 상태 종류 수로 나오던 문제도 고친다(count(*) → sum(n)).
-- ---------------------------------------------------------------------------

create or replace function public.admin_list_lab_applications(
  p_status text default 'all',
  p_search text default null,
  p_sort text default 'newest',
  p_retention text default 'all',
  p_limit integer default 30,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_actor uuid := public._admin_require('lab.view');
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_oldest boolean := coalesce(p_sort, 'newest') = 'oldest';
  v_expired boolean := coalesce(p_retention, 'all') = 'expired';
begin
  return (
    with base as (
      select a.* from public.lab_applications a
      where public._lab_search_match(a, v_search)
        and (not v_expired or a.retention_until <= now())
    ),
    filtered as (select * from base where coalesce(p_status, 'all') = 'all' or status = p_status),
    page as (
      select * from filtered
      order by case when v_oldest then created_at end asc, case when not v_oldest then created_at end desc
      limit v_limit offset v_offset
    )
    select jsonb_build_object(
      'total', (select count(*) from filtered),
      'counts', (
        select jsonb_build_object('all', coalesce(sum(n), 0)) || coalesce(jsonb_object_agg(status, n) filter (where status is not null), '{}'::jsonb)
        from (select status, count(*) as n from base group by status) s
      ),
      'expired_count', (select count(*) from public.lab_applications where retention_until <= now()),
      'can_manage', public._admin_has_permission(v_actor, 'lab.manage'),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', p.id, 'application_no', p.application_no, 'created_at', p.created_at,
          'applicant_name', p.applicant_name, 'phone', p.phone, 'email', p.email, 'instagram_id', p.instagram_id,
          'garment_types', coalesce(p.garment_types, '{}'::text[]), 'garment_type_other', p.garment_type_other,
          'size', p.size, 'size_other', p.size_other, 'design_description', p.design_description,
          'purpose', p.purpose, 'future_production', p.future_production, 'filming_availability', p.filming_availability,
          'image_paths', p.image_paths, 'status', p.status, 'status_changed_at', p.status_changed_at,
          'has_memo', p.admin_memo is not null, 'retention_until', p.retention_until,
          'consents', public._lab_consent_state(p.id),
          'has_filming_agreement', exists (select 1 from public.lab_filming_agreements f where f.application_id = p.id and f.withdrawn_at is null)
        ) order by case when v_oldest then p.created_at end asc, case when not v_oldest then p.created_at end desc)
        from page p
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.admin_list_lab_applications(text, text, text, text, integer, integer) from public, anon;
grant execute on function public.admin_list_lab_applications(text, text, text, text, integer, integer) to authenticated;

create or replace function public.admin_export_lab_applications(
  p_status text default 'all',
  p_search text default null,
  p_retention text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := public._admin_require('lab.view');
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_expired boolean := coalesce(p_retention, 'all') = 'expired';
  v_rows jsonb;
begin
  select coalesce(jsonb_agg(row_data order by created_at desc), '[]'::jsonb) into v_rows
  from (
    select a.created_at, jsonb_build_object(
      'application_no', a.application_no, 'created_at', a.created_at, 'status', a.status,
      'applicant_name', a.applicant_name, 'phone', a.phone, 'email', a.email, 'instagram_id', a.instagram_id,
      'garment_types', coalesce(a.garment_types, '{}'::text[]), 'garment_type_other', a.garment_type_other,
      'size', a.size, 'size_other', a.size_other, 'design_description', a.design_description, 'reason', a.reason,
      'purpose', a.purpose, 'future_production', a.future_production, 'filming_availability', a.filming_availability,
      'image_count', cardinality(a.image_paths), 'admin_memo', a.admin_memo, 'retention_until', a.retention_until,
      'consents', public._lab_consent_state(a.id)
    ) as row_data
    from public.lab_applications a
    where public._lab_search_match(a, v_search)
      and (coalesce(p_status, 'all') = 'all' or a.status = p_status)
      and (not v_expired or a.retention_until <= now())
    order by a.created_at desc
    limit 5000
  ) t;

  perform public._admin_log('lab_application.export', 'lab_application', null, 'CSV 다운로드', null, null, null,
    jsonb_build_object('status', p_status, 'search', v_search, 'retention', p_retention, 'count', jsonb_array_length(v_rows)));

  return v_rows;
end;
$$;

revoke all on function public.admin_export_lab_applications(text, text, text) from public, anon;
grant execute on function public.admin_export_lab_applications(text, text, text) to authenticated;

notify pgrst, 'reload schema';
