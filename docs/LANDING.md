# 마케팅 랜딩페이지 (/landing)

- 공개 주소: https://brand-er1.github.io/clothology-express/landing/
- 파일: `public/landing/index.html` (한 파일, 빌드 없이 그대로 배포), 이미지 `public/landing/img/` (WebP, 공유 썸네일 `og.jpg`)
- 앱(React)과 분리된 정적 페이지라 기존 홈페이지 · 로그인 · 결제 기능에 영향을 주지 않는다.
- 운영 값은 `index.html` 맨 아래 `CFG` 한 곳에서만 바꾼다: `endpoint`(Apps Script URL), `metaPixelId`, `ga4Id`, `kakaoUrl`.
- `endpoint` 가 비어 있으면 신청 버튼은 저장을 시도하지 않고 카카오톡 · 전화 안내만 보여 준다(접수된 척하지 않는다).

## 1. 상담 신청 저장 연결 (Google Apps Script)

신청서는 'Brand-er 잠재고객' 스프레드시트에 **새 탭 '랜딩페이지 상담신청'** 을 만들어 저장한다. 기존 '7~12월 최종' 탭은 메타 잠재고객 양식 열 구조(id, created_time, ad_id …)라 랜딩 항목과 열이 맞지 않아, 섞어 쓰면 기존 데이터 정렬이 깨지므로 건드리지 않는다.

1. 스프레드시트를 열고 **확장 프로그램 → Apps Script**.
2. `docs/landing/brander-landing-leads.gs` 내용을 `Code.gs` 에 전부 붙여 넣고 저장.
3. 함수 선택에서 `setup` 을 골라 **실행** → 권한 승인(스프레드시트 · 드라이브). 탭 2개(상담신청 · 테스트)와 드라이브 폴더가 생긴다.
4. **배포 → 새 배포 → 유형: 웹 앱**. 실행 계정: **나**, 액세스 권한: **모든 사용자**. 배포 후 나오는 `https://script.google.com/macros/s/…/exec` 주소를 복사.
5. `public/landing/index.html` 의 `CFG.endpoint` 에 붙여 넣고 main 에 push(또는 Claude에게 주소를 전달).
6. `https://brand-er1.github.io/clothology-express/landing/?test=1` 에서 테스트 신청 → '랜딩페이지 테스트' 탭에 행이 생기는지 확인. 테스트 모드는 광고 전환을 보내지 않는다.

보안 · 스팸
- 스크립트는 배포한 계정 권한으로 실행된다. 화면에는 URL만 있고 키 · 비밀번호는 없다.
- 숨김 입력칸(봇 차단), 3초 미만 제출 거절, 분당 30건 한도, 같은 접수 ID 재전송 무시, 같은 번호 24시간 내 재신청은 새 행을 만들지 않는다.
- 시트 · 첨부 폴더를 볼 수 있는 사람 = 관리자. 스프레드시트 공유 목록에서 담당자 외 접근을 정리한다. 첨부 이미지는 비공개 드라이브 파일로 저장된다.
- 스크립트 코드를 바꾸면 **배포 관리 → 수정 → 새 버전** 으로 다시 배포해야 반영된다(URL 유지).

## 2. 광고 전환 추적

| 동작 | Meta 픽셀 | GA4 |
| --- | --- | --- |
| 페이지 방문 | PageView | page_view (자동) |
| 상담 버튼 클릭 | ConsultClick (custom) | consult_click |
| 신청서 입력 시작 | FormStart (custom) | form_start |
| 신청 저장 성공 | Lead (eventID = 접수 ID) | generate_lead |

- Lead / generate_lead 는 Apps Script가 저장 성공(`ok: true`)을 돌려준 뒤 한 번만 보낸다. 중복 신청(`duplicate`)이면 보내지 않는다.
- `CFG.metaPixelId`, `CFG.ga4Id` 가 비어 있으면 추적 코드를 불러오지 않는다. 기존 브랜더 픽셀 ID와 GA4 측정 ID를 넣으면 된다. 광고 계정(브랜더 · 보르넬) 설정은 바꾸지 않는다.

## 3. 유입 경로 링크 (UTM)

utm_source · utm_medium · utm_campaign · utm_content 는 원문 그대로, '유입 경로' 열에는 아래 이름으로 저장된다. 첫 방문의 UTM을 세션 동안 유지한다.

| 유입 경로 | 링크 예시 |
| --- | --- |
| 에브리타임 | `…/landing/?utm_source=everytime&utm_medium=community&utm_campaign=2027_spring` |
| 대학 커뮤니티 | `…/landing/?utm_source=univ_community&utm_medium=community&utm_campaign=학교명` |
| 학생회 | `…/landing/?utm_source=student_council&utm_medium=partnership&utm_campaign=학교명` |
| 인스타그램(프로필 · 게시물) | `…/landing/?utm_source=instagram&utm_medium=social&utm_content=bio` |
| 메타광고 | `…/landing/?utm_source=meta&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}` |
| 이메일 영업 | `…/landing/?utm_source=email&utm_medium=outbound&utm_campaign=b2b` |
| 브랜더 LAB | `…/landing/?utm_source=brander_lab&utm_medium=referral` |
| 네이버 | `…/landing/?utm_source=naver&utm_medium=search` |
| 직접 유입 | UTM 없이 접속 |

UTM이 없으면 리퍼러(everytime.kr, instagram.com, naver.com, facebook.com)와 fbclid 로 판단한다.

## 4. brand-er.store/landing 주소

brand-er.store 는 카페24에서 GitHub Pages 앱을 iframe 으로 보여 주는 구조다(docs/seo/CAFE24.md). GitHub 배포만으로는 카페24에 `/landing` 경로를 만들 수 없다. 카페24 관리자에서 다음 중 하나가 필요하다.

- 카페24 디자인 편집에서 `/landing` 페이지(또는 `/landing/index.html`)를 만들고 위 공개 주소로 301 이동시키거나 전체 화면으로 보여 준다.
- 광고에는 당분간 GitHub Pages 주소를 그대로 쓴다(전환 추적 · DB 저장은 동일하게 동작).

## 5. 아직 없는 자료

- 제작 과정 실사 사진(패턴, 봉제, 검수): 해당 단계는 선 아이콘으로 표시. 사진이 생기면 `STEPS` 의 `icon` 을 `img` 로 바꾼다.
- 반팔 티셔츠 · 맨투맨 · 단체복 제작 사례, 실제 고객 후기: 공개 가능한 자료가 없어 넣지 않았다.
- 공식 카카오톡 채널(pf.kakao.com) 주소: 사이트에 있는 '1:1 도움받기' 오픈채팅을 임시로 연결했다.
