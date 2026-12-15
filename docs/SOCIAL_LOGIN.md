# 로그인 (이메일 · 카카오 · Google · 네이버)

| 방식 | 처리 | 설정 위치 |
| --- | --- | --- |
| 이메일 | Supabase Auth (이메일/비밀번호) | Supabase › Authentication › Providers › Email |
| 카카오 | Supabase Auth 기본 제공자 | Supabase › Authentication › Providers › Kakao |
| Google | Supabase Auth 기본 제공자 | Supabase › Authentication › Providers › Google |
| 네이버 | Edge Function `naver-login` (Supabase 기본 미지원) | 아래 참고 |

공통: Supabase › Authentication › URL Configuration 의 Redirect URLs 에 `https://<사이트>/auth/callback` 이 있어야 한다.

## 네이버 로그인 켜기

1. [네이버 개발자센터](https://developers.naver.com/apps) › 애플리케이션 등록
   - 사용 API: **네이버 로그인**
   - 제공 정보: **이메일 주소(필수)**, 이름, 프로필 사진, 휴대전화번호(선택)
   - 서비스 URL: `https://<사이트>`
   - Callback URL: `https://<사이트>/auth/naver/callback` (로컬 개발이면 `http://localhost:8080/auth/naver/callback` 도 추가)
2. Supabase 시크릿 등록
   ```bash
   supabase secrets set NAVER_CLIENT_ID=... NAVER_CLIENT_SECRET=...
   # 선택: 콜백을 받을 사이트 주소만 허용 (쉼표 구분)
   supabase secrets set NAVER_ALLOWED_ORIGINS=https://<사이트>,http://localhost:8080
   ```
3. 함수 배포: `supabase functions deploy naver-login` (config.toml 에 `verify_jwt = false`)
4. 네이버 앱이 "개발 중" 상태면 등록한 테스터 아이디만 로그인된다. 운영 전에 검수 요청을 넣는다.

## 동작

1. 로그인 화면의 "네이버로 시작하기" → `naver-login`(action `authorize`)이 네이버 로그인 주소를 돌려주고 팝업으로 연다. state 는 localStorage 에 둔다.
2. 네이버 → `/auth/naver/callback` → state 확인 후 `naver-login`(action `exchange`)에 인가 코드를 넘긴다.
3. 함수가 네이버 토큰 · 프로필을 받아, 같은 이메일 회원이 없으면 만들고(`user_metadata.provider = "naver"`, 휴대폰 번호가 있으면 `phone_number`), 1회용 매직링크 토큰을 돌려준다(메일 발송 없음).
4. 브라우저가 `verifyOtp({ type: "magiclink" })` 로 세션을 만들고 `/auth/callback` 으로 넘어가 카카오 · 구글과 같은 흐름(팝업 닫기, 프로필 확인, 회원 유형별 첫 화면)을 탄다.

같은 이메일로 이미 가입된 회원은 그 계정으로 로그인되고 `app_metadata.naver_id` 가 연결된다. 이미 다른 네이버 계정이 연결된 이메일이면 거부한다.
