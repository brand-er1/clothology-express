import { BUDGETS, PRODUCTION_TYPES, QUANTITIES, STATUSES } from "./inquiry.ts";

export type InquiryRow = {
  id: string; created_at: string; name: string; company: string | null; email: string | null; phone: string; kakao_id: string | null; instagram: string | null;
  production_type: string; items: string[] | null; quantity: string | null; budget: string | null; desired_delivery: string | null; message: string | null;
  attachments: { path: string; name: string; type: string; size: number }[];
  traffic_source: string | null; utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; utm_content: string | null; utm_term: string | null;
  fbclid: string | null; landing_url: string | null; referrer: string | null; tracking_consent: boolean; status: string; admin_memo: string | null;
  status_updated_at: string | null; is_test: boolean; capi_sent_at: string | null; notified_at: string | null;
};

const lab = (list: readonly { value: string }[], v: string | null, key = "label") => (list.find((x) => x.value === v) as Record<string, string> | undefined)?.[key] ?? v ?? "";
const kst = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().replace("T", " ").slice(0, 19) : "");

export const CSV_COLUMNS: [string, (r: InquiryRow) => string][] = [
  ["접수일시(KST)", (r) => kst(r.created_at)], ["상태", (r) => lab(STATUSES, r.status, "admin")], ["이름", (r) => r.name], ["브랜드·회사", (r) => r.company ?? ""],
  ["전화", (r) => r.phone], ["이메일", (r) => r.email ?? ""], ["카카오톡 ID", (r) => r.kakao_id ?? ""], ["Instagram", (r) => r.instagram ?? ""],
  ["제작 방식", (r) => lab(PRODUCTION_TYPES, r.production_type, "admin")], ["아이템", (r) => (r.items ?? []).join(" / ")],
  ["수량", (r) => lab(QUANTITIES, r.quantity)], ["예산", (r) => lab(BUDGETS, r.budget)], ["희망 납기", (r) => r.desired_delivery ?? ""],
  ["요청 사항", (r) => r.message ?? ""], ["첨부 수", (r) => String((r.attachments ?? []).length)],
  ["유입", (r) => r.traffic_source ?? ""], ["utm_source", (r) => r.utm_source ?? ""], ["utm_medium", (r) => r.utm_medium ?? ""], ["utm_campaign", (r) => r.utm_campaign ?? ""],
  ["utm_content", (r) => r.utm_content ?? ""], ["utm_term", (r) => r.utm_term ?? ""], ["fbclid", (r) => r.fbclid ?? ""], ["랜딩 URL", (r) => r.landing_url ?? ""],
  ["추적 동의", (r) => (r.tracking_consent ? "Y" : "N")], ["담당자 메모", (r) => r.admin_memo ?? ""], ["테스트", (r) => (r.is_test ? "Y" : "")], ["접수 ID", (r) => r.id]
];

/** 엑셀 수식 주입(=,+,-,@ 로 시작) 방지 + RFC4180 이스케이프 */
export function csvCell(v: string) {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
export function toCsv(rows: InquiryRow[]) {
  return [CSV_COLUMNS.map(([h]) => csvCell(h)).join(","), ...rows.map((r) => CSV_COLUMNS.map(([, f]) => csvCell(f(r))).join(","))].join("\r\n");
}
