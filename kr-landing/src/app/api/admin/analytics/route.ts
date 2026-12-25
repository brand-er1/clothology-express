import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/server/supabase-deps";
import { isDbConfigured } from "@/lib/server/env";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (status: number, body: unknown) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
export async function GET(req: NextRequest) {
  if (!isDbConfigured()) return json(503, { error: "DB 설정이 없습니다." });
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return json(401, { error: "로그인이 필요합니다." });
  const { data, error } = await db().auth.getUser(token);
  if (error || !data.user) return json(401, { error: "다시 로그인해 주세요." });
  const admin = await db().from("jp_admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (admin.error || !admin.data) return json(403, { error: "관리자만 사용할 수 있습니다." });
  const result = await db().rpc("kr_landing_metrics");
  if (result.error) return json(503, { error: "방문 분석 DB에 연결하지 못했습니다." });
  return json(200, result.data);
}
