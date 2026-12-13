/*
 * BRAND-ER 랜딩페이지 운영 설정 파일
 * ------------------------------------------------------------
 * 이 파일만 고치면 연동 ID · 성과 수치 · 포트폴리오 이미지를 바꿀 수 있습니다.
 * (GitHub에서 이 파일을 열고 연필 아이콘 → 수정 → Commit 하면 main 배포 후 반영)
 * 자세한 설명: docs/LANDING.md
 */
window.BRANDER_LANDING = {
  /* ---------- 1. 연동 설정 ---------- */
  // Google Apps Script 웹 앱 URL (https://script.google.com/macros/s/…/exec)
  // 비어 있으면 신청서는 저장을 시도하지 않고 카카오톡 · 전화 안내만 표시합니다(접수된 척하지 않음).
  endpoint: "",

  metaPixelId: "",          // 메타 픽셀 ID (숫자 15~16자리)
  ga4Id: "",                // GA4 측정 ID (G-XXXXXXXXXX)
  googleAdsId: "",          // Google Ads 전환 ID (AW-XXXXXXXXX)
  googleAdsLeadLabel: "",   // Google Ads '상담 신청' 전환 라벨 (예: AbCdEfGhIjK)
  naverSiteVerification: "",// 네이버 서치어드바이저 사이트 소유확인 값(선택)

  kakaoUrl: "https://open.kakao.com/o/sxDGCT4h",   // 카카오톡 상담 링크 (공식 채널 생기면 pf.kakao.com 주소로 교체)
  tel: "070-4708-3015",
  privacyUrl: "https://brand-er.store/member/privacy.html",
  consentVersion: "2026-12-12",

  /* ---------- 2. 주요 성과 (SECTION 08) ----------
   * kind:     "확정" = 집계가 끝난 실적, "예상" = 전망치. 화면에 배지로 구분해 표시합니다.
   * verified: 담당자가 근거 자료로 수치를 확인했으면 true. false 인 항목은 공개 화면에 나오지 않고
   *           ?preview=1 주소에서만 '검증 전' 표시와 함께 보입니다.
   * basis:    수치의 근거 · 기준일(화면 하단 주석으로 표시)
   */
  stats: [
    { value: "약 3,000명", label: "누적 제작 문의", kind: "확정", basis: "누적 문의 고객 수, 2026년 12월 기준", verified: false },
    { value: "약 4,000명", label: "월간 활성 사용자", kind: "확정", basis: "브랜더 플랫폼 월간 활성 사용자(MAU), 2026년 12월 기준", verified: false },
    { value: "5,000만원", label: "2026년 예상 매출", kind: "예상", basis: "2026년 연간 매출 전망치이며 확정 실적이 아닙니다", verified: false },
    { value: "특허 출원", label: "AI 기반 의류 디자인 관련 기술", kind: "확정", basis: "특허 출원 완료(등록 전). 출원번호 확인 후 공개", verified: false }
  ],

  /* ---------- 3. 제작 포트폴리오 (SECTION 09) ----------
   * 실제 브랜더가 진행한 제작 사례만 넣습니다. 고객사 · 실적을 임의로 만들지 않습니다.
   * cat: design(디자인 시안) | fabric(원단 선정) | sample(샘플 제작) | product(완성 제품) | detail(봉제·디테일) | label(라벨·패키징)
   * img: public/landing/img/ 안의 파일 이름(확장자 제외). 같은 이름에 @2x 파일이 있으면 hd: true
   * fit: true 면 배경 위에 제품 전체가 보이도록(누끼 이미지), false 면 칸을 꽉 채움(사진)
   */
  portfolio: [
    { cat: "design", img: "hero-ai", hd: true, title: "AI 디자인 시안", note: "브랜더 AI 디자인 도구로 만든 시안" },
    { cat: "fabric", img: "f-jersey", hd: true, title: "헤비 코튼 저지", note: "티셔츠 · 맨투맨용 원단" },
    { cat: "fabric", img: "f-terry", hd: true, title: "프렌치 테리", note: "후드 · 맨투맨용 원단" },
    { cat: "fabric", img: "f-twill", title: "코튼 트윌", note: "팬츠 · 셔츠용 원단" },
    { cat: "fabric", img: "f-denim", title: "데님", note: "팬츠 · 자켓용 원단" },
    { cat: "fabric", img: "f-nylon", title: "우븐 나일론", note: "아우터 · 기능성 원단" },
    { cat: "fabric", img: "f-rib", title: "코튼 리브", note: "시보리 · 이너용 원단" },
    { cat: "product", img: "h-stripe-black", hd: true, title: "스트라이프 후드집업 (블랙)", note: "후드집업 · 아이 패치" },
    { cat: "product", img: "h-stripe-orange", hd: true, title: "스트라이프 후드집업 (오렌지)", note: "후드집업 · 뒷면 스텐실 프린트" },
    { cat: "product", img: "p-leather", hd: true, fit: true, title: "버건디 레더 재킷", note: "자켓" },
    { cat: "product", img: "p-work", hd: true, fit: true, title: "워크 재킷", note: "자켓" },
    { cat: "product", img: "p-hood", hd: true, fit: true, title: "후드 풀오버", note: "후드티" },
    { cat: "product", img: "p-studded", hd: true, fit: true, title: "스터드 후디", note: "후드티" },
    { cat: "product", img: "p-wide", hd: true, fit: true, title: "와이드 트라우저", note: "팬츠" },
    { cat: "product", img: "p-cargo", hd: true, fit: true, title: "벌룬 카고 쇼츠", note: "팬츠" },
    { cat: "product", img: "p-shell", hd: true, fit: true, title: "테크니컬 셸", note: "아우터" },
    { cat: "product", img: "p-perf", hd: true, fit: true, title: "퍼포먼스 쇼츠", note: "기능성 웨어" },
    { cat: "product", img: "p-henley", hd: true, fit: true, title: "카모 헨리넥", note: "상의" },
    { cat: "product", img: "p-roll", hd: true, fit: true, title: "롤드 헴 롱슬리브", note: "상의" },
    { cat: "product", img: "p-halfzip", hd: true, fit: true, title: "리브 하프집업", note: "상의" },
    { cat: "product", img: "p-shirt", hd: true, fit: true, title: "히든 셔츠", note: "셔츠" }
    // 샘플 · 봉제 디테일 · 라벨/패키징 사진이 생기면 예시처럼 추가하세요.
    // { cat: "sample", img: "sample-hoodie-01", title: "후드 1차 샘플", note: "핏 수정 전" },
  ]
};
