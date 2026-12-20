# BRAND-ER 일본 전용 랜딩페이지 (jp-landing)

메타·인스타그램 광고용 일본어 랜딩페이지입니다.
흐름: **광고 → 서비스 이해 → 문의 폼 제출 → LINE 상담 → 견적 → 계약**

- 한국 사이트(루트의 Vite 앱, GitHub Pages)나 한국 광고 계정과 **완전히 분리된 독립 Next.js 앱**입니다.
  - 루트의 `npm test`, CI, `supabase/migrations`, 배포 워크플로는 이 폴더를 건드리지 않습니다.
- 스택: Next.js 15 (App Router), TypeScript, Tailwind CSS, Supabase(새 프로젝트), Vercel 배포를 전제로 합니다.

## 화면 구성

| 경로 | 내용 |
|---|---|
| `/` | 히어로 → 고민 6가지와 Before/After → 서비스 2종과 비교표 → 제작 아이템 12종(클릭 시 폼에 자동 선택) → 원단·제작 예시 → 제작 흐름 6단계 → 문의 폼과 LINE 박스 → FAQ 10개 → 푸터 |
| `/thanks` | 실제 DB 저장이 성공했을 때만 표시합니다(직접 접근하면 `/`로 이동). LINE 친구 추가 버튼과 QR이 있습니다. |
| `/privacy` | 개인정보 처리방침. 일본 APPI 기준이며, 한국으로의 국외 이전 고지와 Cookie·광고 측정 안내를 담았습니다. |
| `/admin` | 관리자 화면(한국어 UI). 로그인, 목록, 검색·필터, 상태 변경, 메모, 첨부 이미지, CSV 다운로드, 광고 소재별 분석을 제공합니다. |

**모바일 하단 고정 버튼**
- 왼쪽은 「LINEで相談」(LINE 그린), 오른쪽은 「無料見積もり」(버건디)입니다.
- LINE URL이 설정되지 않았으면 오른쪽 버튼만 표시합니다.

## 로컬 실행

```bash
cd jp-landing
npm install
cp .env.example .env.local   # 값 채우기
npm run dev                  # http://localhost:3100
```

## 설정이 필요한 항목 (임의로 만들지 않았습니다)

| 항목 | 환경변수 | 없을 때 동작 |
|---|---|---|
| 공식 LINE 친구추가 URL | `NEXT_PUBLIC_LINE_URL` (예: `https://lin.ee/xxxx`) | LINE 버튼·QR·고정바 LINE 버튼을 모두 숨깁니다. |
| 공식 LINE ID | `NEXT_PUBLIC_LINE_ID` (예: `@brander`) | ID 표기를 생략합니다. |
| Supabase URL / anon key | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 관리자 화면에 「설정 필요」가 표시됩니다. |
| Supabase service role key | `SUPABASE_SERVICE_ROLE_KEY` (**절대 NEXT_PUBLIC 금지**) | 폼 제출 시 「準備中」(503)을 반환하며 저장하지 않습니다. |
| Meta Pixel ID (일본 전용 픽셀 권장) | `NEXT_PUBLIC_META_PIXEL_ID` | Pixel을 로드하지 않습니다. |
| Meta CAPI 토큰 | `META_CAPI_ACCESS_TOKEN` (선택) `META_CAPI_TEST_EVENT_CODE` | 서버 Lead 전송을 하지 않습니다. 브라우저 Pixel만 사용합니다. |
| GA4 측정 ID | `NEXT_PUBLIC_GA4_ID` | GA4를 로드하지 않습니다. |
| 사이트 URL | `NEXT_PUBLIC_SITE_URL` (예: `https://jp.brand-er.store`) | OG·canonical·sitemap이 localhost로 나옵니다. |
| 새 문의 알림 | `INQUIRY_NOTIFY_WEBHOOK_URL` (Slack/Make/Zapier) 또는 `RESEND_API_KEY`·`INQUIRY_NOTIFY_EMAIL_TO`·`INQUIRY_NOTIFY_EMAIL_FROM` | 알림 없이 관리자 화면에서만 확인합니다. |
| IP 해시 솔트 | `IP_HASH_SALT` (임의의 긴 문자열) | 빈 솔트로 해시합니다. 설정을 권장합니다. |

**확인이 필요한 콘텐츠**
- **실제 공장·패턴실·봉제 현장 사진**: 받지 못해서 사용하지 않았습니다.
  - 지금은 보유한 원단 사진과 제품 사진만 씁니다.
  - 사진을 주시면 「生地から、完成品まで」 섹션에 추가할 수 있습니다.
- 푸터와 개인정보 처리방침의 사업자 정보(`src/lib/config.ts`의 `company`): 대표자 표기 「キム・ハソン」, 한국어 주소, 사업자번호를 확인해 주세요.
- 개인정보 처리방침: 법무 검토를 권장합니다. Supabase 리전을 정하면 「5. 取り扱いの委託」의 보관 위치 표현을 맞춰 주세요.
- 배송비, 결제 방식, 제작 기간, 일본어 상담 범위: FAQ에서 확정하지 않고 「상담 후 안내」로 작성했습니다.
- 가짜 후기, 제작 실적, 인증·파트너 로고, 크라우드펀딩 내용은 넣지 않았습니다.

## Supabase 설정 (새 프로젝트)

1. 새 프로젝트를 만듭니다. 일본 고객 대상이면 Tokyo(ap-northeast-1) 리전을 권장합니다.
2. SQL Editor에서 `supabase/migrations/20261213000000_jp_inquiries.sql` 전체를 실행합니다.
   - 이 SQL은 테이블, RLS 정책, 트리거, 비공개 Storage 버킷 `jp-inquiry-uploads`를 만듭니다.
   - 여러 번 실행해도 안전합니다.
3. Authentication → Users에서 관리자 계정(이메일·비밀번호)을 만듭니다. 공개 회원가입(Sign up)은 꺼 두는 것을 권장합니다.
4. 관리자를 등록합니다:
   ```sql
   insert into public.jp_admins (user_id, email)
   select id, email from auth.users where email = '관리자@이메일';
   ```
5. Project Settings → API에서 URL, anon key, service_role key를 Vercel 환경변수에 넣습니다.

**보안 구조**
- 방문자(anon)는 테이블을 읽거나 쓸 수 없습니다. 저장은 서버 API(`/api/inquiries`)가 service role로만 합니다.
- 관리자(`jp_admins`에 등록된 계정)는 열람만 할 수 있고, 수정은 `status`와 `admin_memo` 두 컬럼만 가능합니다. 삭제와 다른 컬럼 수정은 거부됩니다.
- 첨부 이미지는 비공개 버킷에 저장됩니다. 관리자만 10분짜리 서명 URL로 열람할 수 있습니다.

## Vercel 배포

1. Vercel에서 이 GitHub 저장소를 Import하고 **Root Directory를 `jp-landing`**으로 지정합니다. Framework는 Next.js(자동)입니다.
2. 위 표의 환경변수를 입력합니다(Production / Preview).
3. 배포 후 원하면 도메인(예: `jp.brand-er.store`)을 연결합니다. 그다음 `NEXT_PUBLIC_SITE_URL`을 맞추고 재배포합니다.

## 구글 시트 연동 (「일본 고객」 시트)

새 문의가 DB에 저장되면, 같은 내용을 구글 시트 맨 아래 행에 자동으로 추가합니다. (관리자 화면에서 바꾼 상태·메모는 시트에 반영되지 않습니다. 시트는 접수 기록용입니다.)

1. 시트를 열고 [확장 프로그램] → [Apps Script] → `google-sheet/Code.gs` 내용을 통째로 붙여넣고 저장
2. ⚙️ [프로젝트 설정] → [스크립트 속성] → 속성 추가: 이름 `SHARED_SECRET`, 값은 길고 무작위한 문자열
3. [배포] → [새 배포] → 유형 「웹 앱」, 실행 계정 「나」, 액세스 권한 「모든 사용자」 → 배포 → 권한 허용
4. Vercel(일본 프로젝트) → Settings → Environment Variables
   - `GOOGLE_SHEET_WEBHOOK_URL` = 3번에서 나온 웹 앱 URL (`https://script.google.com/macros/s/…/exec`)
   - `GOOGLE_SHEET_WEBHOOK_SECRET` = 2번의 값
   → Deployments 에서 Redeploy
5. 확인: `https://brander-jp.vercel.app/?test=1` 에서 신청 → 시트에 「테스트=Y」 행이 생기면 완료

- 1행이 비어 있으면 머리글을 자동으로 씁니다. 기존 행은 지우거나 덮어쓰지 않습니다.
- 같은 접수 ID는 두 번 추가하지 않습니다. 비밀키가 없는 요청은 거부합니다.
- 시트 기록이 실패해도 문의 저장·Lead 이벤트에는 영향이 없습니다(관리자 화면·CSV에는 항상 남음).
- 안 넘어올 때: 관리자 화면(`/admin`) → 「구글 시트」 탭 → 「연결 확인」을 누르면 어느 단계가 문제인지 알려 줍니다.
- 연동 전에 들어온 문의는 「기존 문의 시트로 보내기」로 한 번에 옮길 수 있습니다(이미 있는 행은 건너뜀, 테스트 문의는 제외).
- `Code.gs` 를 고친 뒤에는 [배포] → [배포 관리] → 수정 → 버전 「새 버전」으로 다시 배포해야 반영됩니다.

## 광고 측정

| 이벤트 | Meta | GA4 | 시점 |
|---|---|---|---|
| PageView | 표준 | page_view | 쿠키 동의 후 |
| ViewContent | 표준 | view_content | 서비스 섹션이 화면에 보일 때 1회 |
| Contact + LineClick | 표준 + 커스텀 | contact, line_click | LINE 버튼 클릭 |
| FormStart | 커스텀 | form_start_inquiry | 폼 첫 입력 |
| SelectItem | 커스텀 | select_item | 아이템 카드 클릭 |
| CtaClick | 커스텀 | cta_click | CTA 클릭 |
| **Lead** | 표준 | generate_lead | **DB 저장 성공 응답을 받은 뒤에만, 같은 제출 키로 1회** |

- **중복 방지**
  - Lead의 `eventID`는 제출 키(DB `submission_key`)입니다. 서버 CAPI도 같은 `event_id`로 보내므로 Meta가 중복을 제거합니다.
  - 브라우저에서도 같은 키의 Lead는 다시 보내지 않습니다.
  - 같은 이메일로 10분 안에 다시 보내거나 같은 키로 재전송하면 행을 추가하지 않고 「중복」으로 응답합니다(Lead 없음).
- **동의**
  - 「同意する」를 눌러야 Pixel과 GA4를 로드합니다.
  - 「必要なもののみ」를 선택하면 측정하지 않고, CAPI도 보내지 않습니다. 폼은 그대로 쓸 수 있습니다.
  - 푸터의 「Cookie設定」에서 다시 선택할 수 있습니다.
- **UTM**
  - `utm_source/medium/campaign/content/term`과 `fbclid`를 첫 방문 시 30일간 보관하고, 문의와 함께 저장합니다.
  - 광고 URL 파라미터 예:
    ```
    utm_source=instagram&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{adset.name}}
    ```
  - 관리자 화면의 「광고 소재별 분석」 탭에서 소재(utm_content)·캠페인별 문의 수, 견적 이상 건수, 계약 건수를 볼 수 있습니다.
- **확인 방법**
  - `?debug=1`을 붙이면 브라우저 콘솔에 이벤트가 출력됩니다.
  - `?test=1`로 보낸 문의는 `is_test`로 저장됩니다. Lead와 CAPI를 보내지 않고, 관리자 목록에서는 기본적으로 숨겨집니다.

## 스팸·보안

- 허니팟 필드를 두었고, 페이지 표시 후 3초 안에 제출하면 거부합니다.
- 같은 IP(솔트 해시로만 저장)에서 10분에 5건을 넘으면 거부합니다. 다른 사이트(Origin)에서 오는 제출도 거부합니다.
- **이미지 제한**
  - 최대 3장, 1장 5MB, 합계 4.2MB까지 받습니다(Vercel 요청 한도는 4.5MB).
  - 파일 앞부분 바이트로 JPEG·PNG·WEBP인지 검사합니다.
  - 브라우저에서 긴 변을 1600px로 줄인 JPEG로 압축해 보냅니다.
- CSV는 BOM이 붙은 UTF-8이라 엑셀에서 바로 열립니다. `=`, `+`, `-`, `@`로 시작하는 값은 수식으로 실행되지 않게 처리합니다.
- `/admin`에는 `X-Frame-Options: DENY`, `noindex`, `no-store`가 적용됩니다. 쿠키 배너와 측정 태그도 로드하지 않습니다.

## 테스트

```bash
npm run typecheck   # TypeScript
npm test            # 단위 테스트 (저장 로직·스팸/중복·이미지 검증·CAPI 이벤트·CSV)
npm run test:db     # 실제 PostgreSQL에 마이그레이션 적용 후 RLS 검증 (로컬 postgres 필요)
npm run test:e2e    # 모의 Supabase로 빌드·실행 후 Playwright 검사 (PC/태블릿/모바일, 폼→DB→thanks, Lead·CAPI, 관리자)
```

e2e는 실제 Supabase, Meta, Google, LINE에 접속하지 않습니다. 외부 스크립트는 스텁으로 대체합니다.

## 미국 랜딩 (`public/us.html`, brander-us.vercel.app)

- 한국 랜딩(`kr-landing`)과 같은 디자인·섹션 구성의 정적 영어 페이지입니다. 같은 `/api/inquiries` 로 저장됩니다.
- 스타일은 `public/us.css` 이며, `us-src/`(한국 랜딩과 같은 Tailwind 테마)에서 만듭니다. `us.html` 의 클래스를 바꾼 뒤에는 `npm run build:us-css` 를 실행하세요.
- 연락 수단: 이메일(필수, DB 저장·중복 확인에 사용) + WhatsApp·WeChat ID·Instagram(선택)과 「선호 연락 수단」. WhatsApp·WeChat ID는 문의 내용(message)에, Instagram은 `instagram` 열에 저장됩니다.
