# 브랜더 한국 랜딩 (kr-landing)

일본 랜딩(`jp-landing/`)과 같은 구성의 한국어 제작 상담 페이지입니다. 별도 Next.js 앱으로 Vercel에 배포합니다.
기존 `public/landing/`(GitHub Pages) 페이지와 브랜더 공식 홈페이지는 건드리지 않습니다.

구성: 헤더 → 첫 화면(특징 5개) → 서비스 2개(오리지널 제작 / 단체복) → 상담 신청서 + 카카오톡·전화 → 자주 묻는 질문 10개 → 하단 정보 + 모바일 고정 버튼
그 밖에: `/thanks`(신청 완료), `/privacy`(개인정보처리방침), `/admin`(상담 신청 관리)

## 1. Supabase (일본 랜딩과 같은 프로젝트 사용 가능)

1. Supabase 대시보드 → SQL Editor → `supabase/migrations/20261213100000_kr_inquiries.sql` 내용을 붙여넣고 Run
   - `kr_inquiries` 테이블과 비공개 버킷 `kr-inquiry-uploads` 를 만듭니다. 일본 데이터(`jp_inquiries`)는 건드리지 않습니다.
   - 관리자 목록은 일본 랜딩의 `jp_admins` 를 함께 씁니다. 일본 관리자 계정으로 한국 `/admin` 에도 로그인됩니다.
2. 새 프로젝트에 쓸 경우에만 관리자 등록이 따로 필요합니다:
   ```sql
   insert into public.jp_admins (user_id, email)
   select id, email from auth.users where email = '관리자이메일';
   ```

## 2. Vercel

1. Vercel → Add New → Project → 이 저장소 선택 → **Root Directory: `kr-landing`** → Framework: Next.js
2. Environment Variables (`.env.example` 참고)
   | 이름 | 값 |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | 배포 주소 (예: `https://brander-kr.vercel.app`) |
   | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 일본 랜딩과 같은 값 |
   | `SUPABASE_SERVICE_ROLE_KEY` | 일본 랜딩과 같은 값 (서버 전용, 절대 NEXT_PUBLIC 금지) |
   | `NEXT_PUBLIC_KAKAO_URL` / `NEXT_PUBLIC_TEL` | 없으면 기본값(오픈채팅 링크, 070-4708-3015) 사용. 빈 값이면 버튼 숨김 |
   | `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_GA4_ID`, `META_CAPI_ACCESS_TOKEN` | 받으면 입력 (없으면 계측 안 함) |
3. Deploy → Settings → Domains 에서 주소를 `brander-kr.vercel.app` 처럼 바꿀 수 있습니다.

## 3. 동작 원칙
- 신청서 필수 항목: 고객명(브랜드명), 연락처, 제작 방식, 개인정보 동의. 나머지는 선택
- 저장은 서버(API)만 service_role 로 처리. 방문자는 다른 고객 정보를 읽을 수 없음(RLS)
- 광고 Lead 이벤트는 DB 저장이 실제로 성공한 뒤에만 1번 발생. 픽셀·CAPI가 같은 event_id 사용
- 쿠키(픽셀·GA4)는 동의한 경우에만 불러옴. `?test=1` 로 열면 테스트 데이터로 저장되고 Lead는 보내지 않음
- 같은 전화번호로 10분 안에 다시 보내면 중복으로 처리

## 4. 테스트
```bash
npm install
npm test            # 단위 테스트
npm run typecheck
npm run test:e2e    # 모의 Supabase로 빌드·실행 후 브라우저 테스트 (외부 서비스에 접속하지 않음)
npm run test:db     # 임시 Postgres로 마이그레이션·RLS 검증 (postgresql 16 필요)
```
