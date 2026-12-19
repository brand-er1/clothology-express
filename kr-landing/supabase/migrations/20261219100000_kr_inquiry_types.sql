-- 한국 랜딩 상담 유형 개편 (2026-12-19)
-- 새 상담 유형 6가지를 허용한다. 기존 값(original·print·undecided)은 이미 쌓인 행을 위해 그대로 둔다.
-- 이 마이그레이션을 적용하기 전에 새 페이지를 배포해도 신청은 옛 값으로 저장된다(서버가 자동으로 대체).

alter table public.kr_inquiries drop constraint if exists kr_inquiries_production_type_check;
alter table public.kr_inquiries add constraint kr_inquiries_production_type_check
  check (production_type in (
    'launch', 'reorder', 'enterprise', 'teamwear', 'sample', 'etc',   -- 새 상담 유형
    'original', 'print', 'undecided'                                  -- 이전 신청서 값
  ));
