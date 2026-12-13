# 마케팅 랜딩페이지 (/landing)

- 공개 주소: https://brand-er1.github.io/clothology-express/landing/
- 파일: `public/landing/index.html` (빌드 없이 그대로 배포), 운영 설정 `public/landing/config.js`, 이미지 `public/landing/img/` (WebP, 공유 썸네일 `og.jpg`)
- React 앱과 분리된 정적 페이지라 기존 홈페이지 · 로그인 · 결제 기능에 영향을 주지 않는다. main 에 push 하면 기존 GitHub Pages 배포(deploy.yml)로 함께 올라간다.
- 구성(간소화): 01 메인 · 02 핵심 서비스 7개 + 상담 카드 · 03 상담 신청서 · 04 FAQ
- 2026-12 간소화로 고객 문제 · 쇼핑몰 자체제작 · 제작 과정 · 생산 네트워크 · 제작 품목 · 성과 · 포트폴리오 섹션을 뺐다. `config.js` 의 `stats` · `portfolio` 는 현재 화면에 쓰이지 않는다(다시 넣을 때를 위해 값은 남겨 둠).

## 0. 운영 값 바꾸기 — `public/landing/config.js`

| 항목 | 설명 |
| --- | --- |
| `endpoint` | Apps Script 웹 앱 URL. 비어 있으면 신청 버튼이 저장을 시도하지 않고 카카오톡 · 전화 안내만 보여 준다(접수된 척하지 않음). |
| `metaPixelId` | 메타 픽셀 ID |
| `ga4Id` | GA4 측정 ID (G-…) |
| `googleAdsId`, `googleAdsLeadLabel` | Google Ads 전환 ID (AW-…) 와 '상담 신청' 전환 라벨 |
| `naverSiteVerification` | 네이버 서치어드바이저 소유확인 값(선택) |
| `kakaoUrl` | 카카오톡 상담 링크. 현재 사이트의 '1:1 도움받기' 오픈채팅. 공식 채널(pf.kakao.com)이 생기면 교체 |
| `stats` | (현재 미사용) 성과 수치 (아래 4절) |
| `portfolio` | (현재 미사용) 포트폴리오 이미지 (아래 5절) |

GitHub 에서 `config.js` 를 열고 연필 아이콘으로 고친 뒤 main 에 커밋하면 배포 후 반영된다.

## 1. 상담 신청 저장 연결 (Google Apps Script)

'Brand-er 잠재고객' 스프레드시트에 **새 탭 '랜딩페이지 상담신청'** 을 만들어 저장한다.
기존 탭(7~12월 최종, 브랜더 고객, 7~12월)은 메타 잠재고객 양식 열 구조(id, created_time, ad_id …)라 랜딩 항목과 열이 맞지 않는다. 섞어 쓰면 기존 데이터 정렬이 깨지므로 **쓰지 않고**, 중복 고객 확인을 위해 연락처(phone_number) 열만 읽는다.

1. 스프레드시트를 열고 **확장 프로그램 → Apps Script**.
2. `docs/landing/brander-landing-leads.gs` 내용을 `Code.gs` 에 전부 붙여 넣고 저장.
3. 함수 선택에서 `setup` 을 골라 **실행** → 권한 승인(스프레드시트 · 드라이브). 탭 2개(상담신청 · 테스트)가 맨 뒤에 생기고 드라이브에 첨부 폴더가 생긴다.
4. **배포 → 새 배포 → 유형: 웹 앱**. 실행 계정: **나**, 액세스 권한: **모든 사용자**. 배포 후 나오는 `https://script.google.com/macros/s/…/exec` 주소를 복사.
5. `config.js` 의 `endpoint` 에 붙여 넣고 main 에 반영(또는 Claude에게 주소를 전달).
6. `…/landing/?test=1` 에서 테스트 신청 → **'랜딩페이지 테스트'** 탭에 행이 생기는지 확인. 테스트 모드는 광고 스크립트를 불러오지 않고 전환도 보내지 않는다.
7. 스크립트를 고치면 **배포 관리 → 수정 → 새 버전** 으로 다시 배포해야 반영된다(URL 유지).

### 저장 열

접수 일시 · 고객명/브랜드명 · 연락처 · 이메일 · 고객 유형 · 제작 품목 · 제작 수량 · 예상 예산 · 제작 희망 시기 · 디자인 시안 보유 · 첨부파일(드라이브 링크) · 문의 내용 · 광고 유입 경로 · utm_source · utm_medium · utm_campaign · utm_content · utm_term · 개인정보 동의 · 마케팅 수신 동의 · **상담 진행 상태**(신규/연락 시도/상담 중/견적 발송/샘플 진행/계약/보류/종료 드롭다운) · **중복 고객** · 담당자 메모 · 접수 ID · 유입 페이지 · 리퍼러 · fbclid · gclid · 동의 문구 버전

### 중복 고객 식별 (연락처 · 이메일 기준)

- 같은 연락처로 **10분 안에** 다시 제출 → 이중 제출로 보고 새 행을 만들지 않는다(화면엔 '이미 접수' 안내, 광고 전환 없음).
- 그 외 랜딩 탭에 같은 연락처 또는 이메일이 있으면 → 새 행을 추가하고 '중복 고객' 열에 `랜딩 재신청 N회(최초 날짜)` 표시.
- 기존 메타 잠재고객 탭에 같은 연락처가 있으면 → `기존 잠재고객(탭 이름)` 표시.

### 보안 · 스팸

- 스크립트는 배포한 계정 권한으로 실행된다. 화면에는 URL만 있고 키 · 비밀번호는 없다.
- 서버에서 모든 값을 다시 검증한다(필수값, 휴대폰 형식, 이메일 형식, 선택지 목록, 동의 여부).
- 숨김 입력칸(봇 차단), 페이지 연 지 3초 미만 제출 거절, 전체 분당 30건 · 번호당 하루 5건 한도, 같은 접수 ID 재전송 무시.
- 셀은 텍스트 서식으로 저장(010 유지, 수식 실행 방지), `=`·`+`·`-`·`@` 로 시작하는 값엔 `'` 를 붙인다.
- 첨부 이미지는 브라우저에서 1600px JPEG 로 줄여 최대 3장 전송, 비공개 드라이브 파일로 저장한다. 시트 · 폴더 접근 권한이 있는 사람 = 관리자이므로 공유 목록을 담당자로 제한한다.

## 2. 광고 전환 추적

| 동작 | Meta 픽셀 | GA4 | Google Ads |
| --- | --- | --- | --- |
| 페이지 방문 | PageView | page_view (자동) | (gtag config) |
| 상담 버튼 클릭 | ConsultClick (custom, `location`) | consult_click | |
| 신청서 작성 시작 | FormStart (custom) | lead_form_start | |
| 신청 저장 성공 | **Lead** (eventID = 접수 ID) | **generate_lead** | **conversion** (send_to = ID/라벨, transaction_id = 접수 ID) |
| 카카오톡 버튼 클릭 | Contact | kakao_click | |

- 전환(Lead)은 Apps Script 가 저장 성공을 돌려준 뒤 한 번만 보낸다. 이중 제출(`duplicate`)이면 보내지 않는다. 접수 ID 를 이벤트 ID 로 써서 픽셀 · 전환 API 중복도 제거된다.
- ID 가 비어 있으면 해당 추적 스크립트를 불러오지 않는다. 광고 계정 · 캠페인 설정은 이 페이지에서 바꾸지 않는다. Meta 이벤트 관리자에서 'Lead' 를, Google Ads 에서 '상담 신청' 전환 액션을 만들어 라벨을 넣으면 된다(기존 캠페인은 그대로).
- `?debug=1` 을 붙이면 브라우저 콘솔에 이벤트가 찍힌다. 모든 이벤트는 `window.__brEvents` 에도 남는다.

## 3. 유입 경로 (UTM)

utm_source · medium · campaign · content · term 은 원문 그대로, '광고 유입 경로' 열에는 아래 이름으로 저장된다. 광고 · 외부 유입 정보는 30일 동안 브라우저에 보관해 나중에 다시 와서 신청해도 첫 유입 경로가 남는다(새 광고로 들어오면 갱신).

| 유입 경로 | 링크 예시 |
| --- | --- |
| 메타광고 | `…/landing/?utm_source=meta&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}` |
| 구글광고 | `…/landing/?utm_source=google&utm_medium=cpc&utm_campaign={campaignid}` (gclid 자동 인식) |
| 네이버 | `…/landing/?utm_source=naver&utm_medium=search` |
| 인스타그램(프로필) | `…/landing/?utm_source=instagram&utm_medium=social&utm_content=bio` |
| 카카오 | `…/landing/?utm_source=kakao&utm_medium=message` |
| 이메일 | `…/landing/?utm_source=email&utm_medium=outbound` |

UTM 이 없으면 gclid → 구글광고, fbclid → 메타광고, 리퍼러(google, naver, instagram, facebook, daum) 순으로 판단하고, 없으면 '직접 유입'.

## 4. 주요 성과 수치 (현재 화면에서 제외)

`config.js` 의 `stats` 각 항목:

- `kind`: `"확정"`(집계 끝난 실적) / `"예상"`(전망치). 화면에 '확정 실적' / '예상치' 배지로 구분하고, 예상치가 있으면 하단에 '확정된 실적이 아닙니다' 주석이 붙는다.
- `verified`: 근거 자료로 수치를 확인했으면 `true`. **`false` 인 항목은 공개 화면에 나오지 않는다.** 모든 항목이 `false` 면 섹션 전체가 숨겨진다.
- `…/landing/?preview=1` 로 열면 검증 전 수치도 '검증 전 · 비공개' 배지와 함께 미리 볼 수 있다.
- 현재 4개 항목(누적 문의 약 3,000명, MAU 약 4,000명, 2026년 예상 매출 5,000만원, AI 디자인 기술 특허 출원)은 모두 `verified: false` 로 들어 있다. 근거(문의 집계, 분석 도구 MAU, 매출 전망 근거, 특허 출원번호)를 확인한 뒤 `true` 로 바꾼다.

## 5. 포트폴리오 (현재 화면에서 제외)

- 이미지를 `public/landing/img/` 에 WebP 로 올리고(가로 600px 내외, 선명한 버전은 같은 이름 `@2x`), `config.js` `portfolio` 에 `{ cat, img, title, note }` 한 줄을 추가한다.
- 분류(cat): design 디자인 시안 · fabric 원단 선정 · sample 샘플 제작 · product 완성 제품 · detail 봉제·디테일 · label 라벨·패키징.
- **실제 브랜더가 진행한 사례만** 넣는다. 사례가 없는 분류는 '사례를 정리하고 있습니다' 안내가 나온다(현재 샘플 · 봉제 디테일 · 라벨/패키징 사진 없음).

## 6. 테스트

```bash
node --test scripts/landing/apps-script.test.mjs   # Apps Script 저장 로직(mock 시트)
node scripts/landing/landing.e2e.mjs               # 브라우저: PC · 태블릿 · 모바일, 신청 · 첨부 · 오류 · 중복 · 전환 이벤트
```

브라우저 테스트는 Playwright 가 필요하고, 실제 광고 계정 · 시트에는 아무것도 보내지 않는다(픽셀 · gtag · Apps Script 를 가짜로 대체).

## 7. brand-er.store/landing 주소

brand-er.store 는 카페24에서 GitHub Pages 앱을 iframe 으로 보여 주는 구조다(docs/seo/CAFE24.md). GitHub 배포만으로는 카페24에 `/landing` 경로를 만들 수 없으므로 카페24 관리자에서 `/landing` 페이지를 만들고 위 공개 주소로 이동시키거나, 광고에는 GitHub Pages 주소를 그대로 쓴다(전환 추적 · DB 저장은 동일).

## 8. 아직 없는 자료

- 제작 과정 실사 사진(패턴, 봉제, 라벨, 검수): 해당 카드는 선 아이콘으로 표시. 사진이 생기면 index.html 의 해당 `svg` 를 `img` 로 바꾸고 포트폴리오에도 추가.
- 스커트 · 원피스, 코트 제작 사진: 품목 카드는 선 그림으로 표시.
- 티셔츠 · 맨투맨 · 단체복(폴로) 카드는 브랜더 앱의 의류 템플릿 이미지를 쓴다(제작 사례로 표시하지 않음).
- 고객 후기 · 고객사 로고: 공개 가능한 자료가 없어 넣지 않았다.
