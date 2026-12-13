// 구글 시트 「Brand-er 잠재고객」 → 「한국 랜딩 상담신청」 탭에 추가할 한 행(순수 함수·단위 테스트 대상)
import { BUDGETS, PRODUCTION_TYPES, QUANTITIES } from "../inquiry.ts";

type Row = Record<string, unknown>;
const lab = (list: readonly { value: string }[], v: unknown, key = "label") => (list.find((x) => x.value === v) as Record<string, string> | undefined)?.[key] ?? (v == null ? "" : String(v));
const str = (v: unknown) => (v == null ? "" : String(v));
const kst = (d: Date) => new Date(d.getTime() + 9 * 3600e3).toISOString().replace("T", " ").slice(0, 19);

/** 시트 열 순서. 바꾸면 이미 쌓인 행과 어긋나므로 끝에만 추가할 것. 「기존 고객」은 Apps Script 가 채운다. */
export const SHEET_COLUMNS: [string, (r: Row, id: string, at: Date) => string][] = [
  ["접수일시(KST)", (_r, _id, at) => kst(at)],
  ["고객명/브랜드명", (r) => str(r.name)],
  ["연락처", (r) => str(r.phone)],
  ["이메일", (r) => str(r.email)],
  ["카카오톡 ID", (r) => str(r.kakao_id)],
  ["인스타그램", (r) => str(r.instagram)],
  ["브랜드·회사", (r) => str(r.company)],
  ["제작 방식", (r) => lab(PRODUCTION_TYPES, r.production_type, "admin")],
  ["제작 품목", (r) => (Array.isArray(r.items) ? r.items.join(" / ") : "")],
  ["제작 수량", (r) => lab(QUANTITIES, r.quantity)],
  ["예상 예산", (r) => lab(BUDGETS, r.budget)],
  ["제작 희망 시기", (r) => str(r.desired_delivery)],
  ["문의 내용", (r) => str(r.message)],
  ["첨부 수", (r) => String(Array.isArray(r.attachments) ? r.attachments.length : 0)],
  ["기존 고객", () => ""],
  ["유입 경로", (r) => str(r.traffic_source)],
  ["utm_source", (r) => str(r.utm_source)],
  ["utm_medium", (r) => str(r.utm_medium)],
  ["utm_campaign", (r) => str(r.utm_campaign)],
  ["utm_content", (r) => str(r.utm_content)],
  ["utm_term", (r) => str(r.utm_term)],
  ["랜딩 URL", (r) => str(r.landing_url)],
  ["추적 동의", (r) => (r.tracking_consent ? "Y" : "N")],
  ["테스트", (r) => (r.is_test ? "Y" : "")],
  ["접수 ID", (_r, id) => id]
];

export const sheetHeaders = () => SHEET_COLUMNS.map(([h]) => h);
export const buildSheetRow = (row: Row, id: string, at: Date) => SHEET_COLUMNS.map(([, f]) => f(row, id, at));
