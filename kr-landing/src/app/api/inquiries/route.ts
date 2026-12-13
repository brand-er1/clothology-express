import { NextResponse, after, type NextRequest } from "next/server";
import { submitInquiry, type Upload } from "@/lib/server/submit";
import { supabaseDeps, markInquiry } from "@/lib/server/supabase-deps";
import { serverEnv, isDbConfigured } from "@/lib/server/env";
import { buildLeadEvent, sendLeadToCapi } from "@/lib/server/meta-capi";
import { notifyNewInquiry } from "@/lib/server/notify";
import { appendToSheet } from "@/lib/server/sheet";
import { PRODUCTION_TYPES } from "@/lib/inquiry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (status: number, body: unknown) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: NextRequest) {
  if (!isDbConfigured()) return json(503, { ok: false, error: "지금은 신청서를 준비 중입니다. 카카오톡이나 전화로 문의해 주세요." });
  // 같은 사이트에서 보낸 요청만 받는다
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return json(403, { ok: false, error: "전송하지 못했습니다." });

  let raw: unknown; const uploads: Upload[] = [];
  try {
    const form = await req.formData();
    raw = JSON.parse(String(form.get("payload") ?? "{}"));
    for (const f of form.getAll("images")) {
      if (typeof f === "string") continue;
      uploads.push({ name: f.name || "image", type: f.type, bytes: new Uint8Array(await f.arrayBuffer()) });
    }
  } catch {
    return json(400, { ok: false, error: "전송 내용을 읽지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요." });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip");
  const userAgent = req.headers.get("user-agent");
  const result = await submitInquiry(raw, uploads, { ip, userAgent }, {
    ...supabaseDeps,
    ipSalt: serverEnv.ipSalt,
    afterSave: ({ id, row, inquiry, clientIp }) => {
      // 응답을 보낸 뒤 실행 (고객을 기다리게 하지 않음)
      after(async () => {
        try {
          if (inquiry.trackingConsent && !inquiry.test) {
            const ok = await sendLeadToCapi(buildLeadEvent({
              eventId: inquiry.submissionKey, email: inquiry.email, phone: inquiry.phone, fbp: row.fbp as string | null, fbc: row.fbc as string | null,
              ip: clientIp, userAgent, url: (row.landing_url as string | null) ?? req.headers.get("referer"),
              contentName: PRODUCTION_TYPES.find((p) => p.value === inquiry.productionType)?.label ?? inquiry.productionType
            }));
            if (ok) await markInquiry(id, { capi_sent_at: new Date().toISOString() });
          }
        } catch (e) { console.error("capi", e); }
        try { if (await notifyNewInquiry(row, id)) await markInquiry(id, { notified_at: new Date().toISOString() }); } catch (e) { console.error("notify", e); }
        try { await appendToSheet(row, id); } catch (e) { console.error("sheet", e); }
      });
    }
  });
  return json(result.status, result.body);
}
