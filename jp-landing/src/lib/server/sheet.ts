// 새 문의를 구글 시트(Apps Script 웹 앱)로 보낸다. URL·비밀키가 없으면 아무것도 하지 않는다.
import "server-only";
import { serverEnv } from "./env";
import { buildSheetRow, sheetHeaders } from "./sheet-row.ts";
import type { InquiryRow } from "./submit";

export async function appendToSheet(row: InquiryRow, id: string, at = new Date()): Promise<boolean> {
  if (!serverEnv.sheetWebhookUrl || !serverEnv.sheetWebhookSecret) return false;
  const res = await fetch(serverEnv.sheetWebhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret: serverEnv.sheetWebhookSecret, id, headers: sheetHeaders(), row: buildSheetRow(row, id, at) }),
    redirect: "follow"
  });
  const out = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !out?.ok) console.error("sheet append failed", res.status, out?.error ?? "");
  return Boolean(res.ok && out?.ok);
}
