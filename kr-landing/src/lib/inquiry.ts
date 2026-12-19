// 상담 신청서의 선택지와 검증 규칙. 신청서(브라우저)와 API(서버)가 함께 사용한다.
import { z } from "zod";

export const PRIVACY_VERSION = "2026-12-13";

/** 상담 유형 (신청서에 보이는 6가지). legacy: DB 제약이 아직 옛 값만 허용할 때 대신 저장할 값 */
export const PRODUCTION_TYPES = [
  { value: "launch", label: "브랜드 런칭 및 자체 제작", admin: "브랜드 런칭·자체 제작", legacy: "original" },
  { value: "reorder", label: "기존 브랜드 생산 및 리오더", admin: "기존 브랜드 생산·리오더", legacy: "original" },
  { value: "enterprise", label: "패션 기업 대량 생산 및 납품", admin: "기업 대량 생산·납품", legacy: "original" },
  { value: "teamwear", label: "기성품 단체복 제작", admin: "기성품 단체복", legacy: "teamwear" },
  { value: "sample", label: "패턴 및 샘플 개발", admin: "패턴·샘플 개발", legacy: "original" },
  { value: "etc", label: "기타 문의", admin: "기타 문의", legacy: "undecided" }
] as const;

/** 이전 신청서의 제작 방식. 기존 접수 건 표시와 캐시된 옛 페이지의 전송을 위해 남겨 둔다. */
export const LEGACY_TYPES = [
  { value: "original", label: "오리지널 의류 제작", admin: "오리지널 자체제작" },
  { value: "print", label: "프린트·자수 가공", admin: "프린트·자수 가공" },
  { value: "undecided", label: "아직 미정", admin: "미정" }
] as const;

/** 관리자 화면·시트·알림에서 라벨을 찾을 때 쓰는 전체 목록 */
export const ALL_TYPES = [...PRODUCTION_TYPES, ...LEGACY_TYPES] as const;

/** 브랜드 의류 생산 품목 (신청서 선택지) */
export const ITEMS = [
  "티셔츠", "긴팔 티셔츠", "맨투맨", "후드티", "후드집업", "셔츠", "팬츠", "스커트", "원피스", "니트",
  "자켓", "코트", "패딩", "스포츠웨어", "기타"
] as const;

/** 기성품 단체복 카탈로그 품목 */
export const CATALOG_ITEMS = ["라운드 반팔 티셔츠", "카라 반팔 티셔츠", "단체 맨투맨", "단체 후드티", "후드 집업", "바람막이", "하프팬츠"] as const;

/** 이전 신청서의 품목. 옛 페이지에서 온 전송도 받기 위해 허용만 한다. */
const LEGACY_ITEMS = ["반팔·긴팔 티셔츠", "후드티·후드집업", "스커트·원피스", "자켓·점퍼", "단체복·유니폼"] as const;
const ALL_ITEMS = [...new Set([...ITEMS, ...CATALOG_ITEMS, ...LEGACY_ITEMS])] as [string, ...string[]];

export const QUANTITIES = [
  { value: "lt20", label: "20장 미만" },
  { value: "20-49", label: "20~49장" },
  { value: "50-99", label: "50~99장" },
  { value: "100-299", label: "100~299장" },
  { value: "300plus", label: "300장 이상" },
  { value: "undecided", label: "아직 미정" }
] as const;

export const BUDGETS = [
  { value: "lt1m", label: "100만원 미만" },
  { value: "1m-3m", label: "100~300만원" },
  { value: "3m-5m", label: "300~500만원" },
  { value: "5m-10m", label: "500~1,000만원" },
  { value: "10mplus", label: "1,000만원 이상" },
  { value: "undecided", label: "상담 후 결정" }
] as const;

export const DELIVERIES = ["1개월 이내", "1~2개월", "2~3개월", "3개월 이후", "아직 미정"] as const;

export const STATUSES = [
  { value: "new", admin: "신규 문의" },
  { value: "contacted", admin: "연락 완료" },
  { value: "in_progress", admin: "상담 진행 중" },
  { value: "quoted", admin: "견적 발송" },
  { value: "contracted", admin: "계약 완료" },
  { value: "closed", admin: "상담 종료" }
] as const;

export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** 휴대폰·일반 전화번호를 010-1234-5678 형태로 정리. 형식이 맞지 않으면 null */
export function normalizePhone(v: string): string | null {
  const d = v.replace(/[^\d]/g, "").replace(/^82(?=1|[2-6]|70)/, "0");
  if (!/^0\d{8,10}$/.test(d)) return null;
  if (d.startsWith("02")) return d.length === 9 ? `02-${d.slice(2, 5)}-${d.slice(5)}` : `02-${d.slice(2, 6)}-${d.slice(6)}`;
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

const vals = <T extends readonly { value: string }[]>(list: T) => list.map((x) => x.value) as [T[number]["value"], ...T[number]["value"][]];
const optText = (max: number) =>
  z.string().trim().max(max, `${max}자 이내로 입력해 주세요.`).optional().transform((v) => (v ? v : undefined));

export const inquirySchema = z.object({
  submissionKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/, "페이지를 새로고침한 뒤 다시 시도해 주세요."),
  name: z.string().trim().min(1, "고객명 또는 브랜드명을 입력해 주세요.").max(80, "이름은 80자 이내로 입력해 주세요."),
  company: optText(120),
  phone: z.string().trim().max(30).transform((v, ctx) => {
    const p = normalizePhone(v);
    if (!p) { ctx.addIssue({ code: "custom", message: "연락 가능한 전화번호를 정확히 입력해 주세요." }); return z.NEVER; }
    return p;
  }),
  productionType: z.enum(vals(ALL_TYPES), { message: "상담 유형을 선택해 주세요." }),
  items: z.array(z.enum(ALL_ITEMS)).max(ALL_ITEMS.length).default([]),
  /** 상담 유형별 추가 질문의 답 [질문, 답]. 서버에서 문의 내용 앞에 붙여 저장한다. */
  details: z.array(z.tuple([z.string().trim().min(1).max(30), z.string().trim().min(1).max(600)])).max(12).default([]),
  quantity: z.enum(vals(QUANTITIES)).optional(),
  budget: z.enum(vals(BUDGETS)).optional(),
  kakaoId: optText(60),
  email: z.string().trim().toLowerCase().max(200).optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || z.email().safeParse(v).success, "이메일 형식을 확인해 주세요."),
  instagram: optText(60).transform((v) => v?.replace(/^@/, "")),
  desiredDelivery: z.enum(DELIVERIES).optional(),
  message: optText(3000),
  privacyConsent: z.literal(true, { message: "개인정보 수집·이용에 동의해 주세요." }),
  trackingConsent: z.boolean().default(false),
  // 유입 정보
  attribution: z.object({
    utm_source: optText(150), utm_medium: optText(150), utm_campaign: optText(150),
    utm_content: optText(150), utm_term: optText(150), fbclid: optText(500),
    landing_url: optText(1000), referrer: optText(1000)
  }).prefault({}),
  fbp: optText(200),
  fbc: optText(600),
  // 스팸 방지
  website: z.string().max(0, "전송하지 못했습니다.").optional(),
  elapsedMs: z.number().int().min(0),
  test: z.boolean().optional()
});

/** 추가 질문의 답을 문의 내용 앞에 붙인다 (DB message 열 3000자 제한 안에서) */
export function composeMessage(details: [string, string][], message?: string): string | undefined {
  const head = details.length ? ["[상담 세부 정보]", ...details.map(([k, v]) => `- ${k}: ${v}`)].join("\n") : "";
  const all = [head, message ?? ""].filter(Boolean).join("\n\n");
  return all ? all.slice(0, 3000) : undefined;
}

export type InquiryInput = z.input<typeof inquirySchema>;
export type Inquiry = z.output<typeof inquirySchema>;

/** 유입 경로 표시 이름 (관리자 화면·분석용) */
export function trafficSource(a: { utm_source?: string; utm_medium?: string; fbclid?: string; referrer?: string }): string {
  const s = `${a.utm_source ?? ""} ${a.utm_medium ?? ""}`.toLowerCase();
  const r = (a.referrer ?? "").toLowerCase();
  if (/(^|\s)(ig|instagram)/.test(s)) return /paid|cpc|ads?\b|cpm/.test(s) ? "메타광고(인스타그램)" : "인스타그램";
  if (/facebook|(^|\s)fb|meta/.test(s)) return "메타광고";
  if (/naver/.test(s)) return /cpc|paid|ads?\b|powerlink/.test(s) ? "네이버광고" : "네이버";
  if (/kakao/.test(s)) return "카카오";
  if (/google|youtube/.test(s)) return /cpc|paid|ads?\b/.test(s) ? "구글광고" : "구글";
  if (/everytime/.test(s)) return "에브리타임";
  if (/tiktok/.test(s)) return "틱톡";
  if (a.utm_source) return `기타(${a.utm_source})`;
  if (a.fbclid) return "메타광고";
  if (/instagram\.com/.test(r)) return "인스타그램";
  if (/facebook\.com/.test(r)) return "페이스북";
  if (/naver\.com/.test(r)) return "네이버 검색";
  if (/google\./.test(r)) return "구글 검색";
  if (/daum\.net|kakao/.test(r)) return "다음·카카오";
  if (r) { try { return `기타(${new URL(r).hostname})`; } catch { return "기타"; } }
  return "직접 방문";
}

/** 파일 앞부분 바이트로 이미지 형식을 확인 (확장자·Content-Type 위조 방지) */
export function sniffImage(bytes: Uint8Array): (typeof IMAGE_TYPES)[number] | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}
export const UPLOAD_BUCKET = "kr-inquiry-uploads";
export const TABLE = "kr_inquiries";
