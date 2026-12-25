-- 한국 랜딩 전용 방문 분석: 익명 브라우저 ID와 체류시간. 고객 PII 없음.
create table if not exists public.kr_landing_visits (
  visit_id uuid primary key,
  visitor_id uuid not null,
  session_id uuid not null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  active_seconds integer not null default 0 check (active_seconds between 0 and 14400),
  device text not null check (device in ('mobile','desktop','tablet')),
  source text not null check (source in ('meta','google','naver','direct','other'))
);
create index if not exists kr_landing_visits_started_idx on public.kr_landing_visits(started_at);
alter table public.kr_landing_visits enable row level security;
revoke all on public.kr_landing_visits from public, anon, authenticated;
grant select, insert, update, delete on public.kr_landing_visits to service_role;

-- Idempotent heartbeat: older/retried requests cannot lower recorded time.
create or replace function public.kr_landing_record_visit(p_visit uuid,p_visitor uuid,p_session uuid,p_seconds integer,p_device text,p_source text)
returns void language sql security invoker set search_path = public, pg_temp as $$
  insert into public.kr_landing_visits(visit_id,visitor_id,session_id,active_seconds,device,source)
  values(p_visit,p_visitor,p_session,least(greatest(p_seconds,0),15),p_device,p_source)
  on conflict (visit_id) do update set
    active_seconds = greatest(kr_landing_visits.active_seconds,
      least(greatest(p_seconds,0),14400,
      greatest(15,extract(epoch from now()-kr_landing_visits.started_at)::int+15))),
    last_seen_at = now()
  where kr_landing_visits.visitor_id=excluded.visitor_id
    and kr_landing_visits.session_id=excluded.session_id;
$$;
revoke all on function public.kr_landing_record_visit(uuid,uuid,uuid,integer,text,text) from public, anon, authenticated;
grant execute on function public.kr_landing_record_visit(uuid,uuid,uuid,integer,text,text) to service_role;

create or replace function public.kr_landing_metrics()
returns jsonb language sql stable security invoker set search_path = public, pg_temp as $$
with bounds as (
  select (now() at time zone 'Asia/Seoul')::date as today
), visits as (
  select v.*, (v.started_at at time zone 'Asia/Seoul')::date as day
  from public.kr_landing_visits v cross join bounds b
  where v.started_at >= ((b.today-29)::timestamp at time zone 'Asia/Seoul')
), sessions as (
  select session_id, sum(active_seconds) as secs from visits group by session_id
), dates as (
  select generate_series(b.today-29,b.today,interval '1 day')::date as day from bounds b
), daily_visits as (
  select day,count(distinct visitor_id) as visitors,count(distinct session_id) as sessions,
    count(*) as views from visits group by day
), daily_sessions as (
  select day, session_id,sum(active_seconds) as seconds from visits group by day,session_id
), daily_duration as (
  select day,round(avg(seconds)) as seconds from daily_sessions group by day
), inqs as (
  select (created_at at time zone 'Asia/Seoul')::date as day,count(*) as inquiries
  from public.kr_inquiries cross join bounds
  where not is_test and created_at >= ((today-29)::timestamp at time zone 'Asia/Seoul') group by 1
)
select jsonb_build_object(
  'updatedAt',now(),
  'firstTrackedAt',(select min(started_at) from public.kr_landing_visits),
  'dau',(select count(distinct visitor_id) from visits,bounds where day=today),
  'wau',(select count(distinct visitor_id) from visits,bounds where day>=today-6),
  'mau',(select count(distinct visitor_id) from visits),
  'sessions',(select count(*) from sessions),
  'views',(select count(*) from visits),
  'avgSeconds',(select round(avg(secs)) from sessions),
  'allInquiries',(select count(*) from public.kr_inquiries where not is_test),
  'newInquiries',(select count(*) from public.kr_inquiries where not is_test and status='new'),
  'todayInquiries',(select coalesce(sum(inquiries),0) from inqs,bounds where day=today),
  'periodInquiries',(select coalesce(sum(inquiries),0) from inqs),
  'daily',(select coalesce(jsonb_agg(jsonb_build_object('date',d.day,'visitors',coalesce(v.visitors,0),'sessions',coalesce(v.sessions,0),'views',coalesce(v.views,0),'avgSeconds',t.seconds,'inquiries',coalesce(i.inquiries,0)) order by d.day),'[]'::jsonb)
    from dates d left join daily_visits v using(day) left join daily_duration t using(day) left join inqs i using(day)),
  'devices',(select coalesce(jsonb_object_agg(device,n),'{}'::jsonb) from (select device,count(distinct visitor_id) n from visits group by device) x),
  'sources',(select coalesce(jsonb_object_agg(source,n),'{}'::jsonb) from (select source,count(distinct visitor_id) n from visits group by source) x)
);
$$;
revoke all on function public.kr_landing_metrics() from public, anon, authenticated;
grant execute on function public.kr_landing_metrics() to service_role;
