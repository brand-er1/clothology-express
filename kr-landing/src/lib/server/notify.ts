// 신규 상담 신청 알림. Webhook(Slack/Make/Zapier 등)과 Resend 메일 지원. 둘 다 없으면 아무것도 하지 않는다.
import "server-only";
import { serverEnv } from "./env";
import { PRODUCTION_TYPES, QUANTITIES, BUDGETS } from "../inquiry";
import type { InquiryRow } from "./submit";

export function summarize(row: InquiryRow, id: string) {
  const label = <T extends readonly { value: string }[]>(list: T, v: unknown) => (list.find((x) => x.value === v) as { label?: string; admin?: string } | undefined);
  const lines = [
    `[BRAND-ER KR] 신규 상담 신청${row.is_test ? " (테스트)" : ""}`,
    `이름: ${row.name}${row.company ? ` / ${row.company}` : ""}`,
    `제작 방식: ${label(PRODUCTION_TYPES, row.production_type)?.admin ?? row.production_type}`,
    `품목: ${(row.items as string[]).join(", ") || "-"}`,
    `수량: ${label(QUANTITIES, row.quantity)?.label ?? "-"} / 예산: ${label(BUDGETS, row.budget)?.label ?? "-"}`,
    `유입: ${row.traffic_source}${row.utm_content ? ` (소재: ${row.utm_content})` : ""}`,
    `첨부: ${(row.attachments as unknown[]).length}장`,
    serverEnv.siteUrl ? `관리자: ${serverEnv.siteUrl.replace(/\/$/, "")}/admin?id=${id}` : ""
  ].filter(Boolean);
  // 개인정보(전화·이메일·카카오톡 ID)는 외부 알림에 넣지 않는다. 관리자 화면에서 확인.
  return lines.join("\n");
}

export async function notifyNewInquiry(row: InquiryRow, id: string): Promise<boolean> {
  const text = summarize(row, id);
  const jobs: Promise<Response>[] = [];
  if (serverEnv.notifyWebhook) jobs.push(fetch(serverEnv.notifyWebhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, id }) }));
  if (serverEnv.resendKey && serverEnv.notifyTo && serverEnv.notifyFrom)
    jobs.push(fetch("https://api.resend.com/emails", {
      method: "POST", headers: { authorization: `Bearer ${serverEnv.resendKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: serverEnv.notifyFrom, to: serverEnv.notifyTo.split(",").map((s) => s.trim()), subject: "[BRAND-ER KR] 신규 제작 상담 신청", text })
    }));
  if (!jobs.length) return false;
  const res = await Promise.allSettled(jobs);
  return res.some((r) => r.status === "fulfilled" && r.value.ok);
}
