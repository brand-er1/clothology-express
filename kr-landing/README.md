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
   | `NEXT_PUBLIC_KAKAO_URL` / `NEXT_PUBLIC_TEL` | 없으면 기본값(오픈채팅 링크, 010-5946-4710) 사용. 빈 값이면 버튼 숨김 |
   | `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_GA4_ID`, `META_CAPI_ACCESS_TOKEN` | 받으면 입력 (없으면 계측 안 함) |
3. Deploy → Settings → Domains 에서 주소를 `brander-kr.vercel.app` 처럼 바꿀 수 있습니다.

## 구글 시트 연동 (「Brand-er 잠재고객」)

새 상담 신청이 DB에 저장되면 「Brand-er 잠재고객」 스프레드시트의 **새 탭 「한국 랜딩 상담신청」** 맨 아래에 자동으로 추가합니다.
기존 탭(7~12월 최종·브랜더 고객·7~12월 등 메타 잠재고객 양식)은 열 구조가 달라 쓰지 않고 읽기만 합니다.
「기존 고객」 열에는 다른 탭의 연락처와 같으면 `기존 잠재고객(탭 이름)`, 이 탭에 같은 연락처가 있으면 `랜딩 재신청 N회(최초 날짜)` 를 적습니다.

1. 스프레드시트 → [확장 프로그램] → [Apps Script] → `google-sheet/Code.gs` 를 통째로 붙여넣고 저장
2. ⚙️ [프로젝트 설정] → [스크립트 속성] → `SHARED_SECRET` 추가(길고 무작위한 값)
3. [배포] → [새 배포] → 웹 앱 · 실행 계정 「나」 · 액세스 권한 「모든 사용자」 → 웹 앱 URL(…/exec) 복사
4. Vercel(한국 프로젝트) → Environment Variables: `GOOGLE_SHEET_WEBHOOK_URL`, `GOOGLE_SHEET_WEBHOOK_SECRET` → Redeploy
5. `/admin` → 「구글 시트」 탭 → 「연결 확인」 (성공하면 탭이 생기고 확인용 행 1줄이 추가됨) → 「기존 신청 시트로 보내기」

- 기존 행은 지우거나 덮어쓰지 않고, 같은 접수 ID는 두 번 추가하지 않습니다. 비밀키가 없는 요청은 거부합니다.
- 시트 기록이 실패해도 상담 신청 저장과 광고 Lead 이벤트에는 영향이 없습니다.
- 관리자 화면에서 바꾼 상태·메모는 시트에 반영되지 않습니다(시트는 접수 기록용).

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

## 운영 대시보드 (한국 전용)
- /admin → 대시보드: 오늘 DAU, 최근 7일 WAU·30일 MAU, 세션·조회, 평균 활성 체류시간, 일별 추이 및 미응대 문의. 방문 통계는 측정 동의 이후부터 수집하며 과거 데이터는 복원되지 않습니다.
- `20261225070145_kr_landing_analytics.sql` 마이그레이션이 필요합니다. 해당 테이블과 집계 RPC는 service_role만 접근 가능하며 관리자 API가 jp_admins를 확인합니다.
- /admin → 구글 시트: 읽기 전용 누락 확인은 업데이트한 Code.gs의 새 웹 앱 버전을 사용합니다(기존 비밀키·URL 유지, 한국 운영 웹 앱 v2에 적용). 기존 웹 앱만으로도 「기존 신청 시트로 보내기」는 실제 접수 ID를 대조하여 누락만 복구하며, 페이지 단위로 전체 문의를 검사합니다.
