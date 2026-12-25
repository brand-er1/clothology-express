import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/server/supabase-deps";
import { isDbConfigured } from "@/lib/server/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const response = (status: number) => new NextResponse(null, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: NextRequest) {
  if (!isDbConfigured()) return response(503);
  if (req.headers.get("origin") !== req.nextUrl.origin || req.headers.get("sec-fetch-site") === "cross-site") return response(403);
  if (/bot|crawler|spider|headless/i.test(req.headers.get("user-agent") || "")) return response(204);
  try {
    if (Number(req.headers.get("content-length") || 0) > 1024) return response(413);
    const raw = await req.text();
    if (raw.length > 1024) return response(413);
    const { visit, visitor, session, seconds, device, source, consent } = JSON.parse(raw);
    if (consent !== true || ![visit,visitor,session].every((v) => typeof v === "string" && uuid.test(v)) ||
      !Number.isInteger(seconds) || seconds < 0 || seconds > 14400 ||
      !["mobile","desktop","tablet"].includes(device) || !["meta","google","naver","direct","other"].includes(source)) return response(400);
    const { error } = await db().rpc("kr_landing_record_visit", { p_visit: visit, p_visitor: visitor, p_session: session, p_seconds: seconds, p_device: device, p_source: source });
    if (error) { console.error("kr analytics record failed", error.code); return response(503); }
    return response(204);
  } catch { return response(400); }
}
