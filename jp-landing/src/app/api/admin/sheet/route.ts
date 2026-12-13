// 관리자 전용: 구글 시트 연결 확인 / 기존 문의를 시트로 보내기. 로그인한 관리자(jp_admins)만 사용할 수 있다.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/server/supabase-deps";
import { isDbConfigured } from "@/lib/server/env";
import { postRowToSheet, sheetConfigured } from "@/lib/server/sheet";
import { TABLE_JP } from "@/lib/server/tables";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (status: number, body: unknown) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: NextRequest) {
  if (!isDbConfigured()) return json(503, { ok: false, error: "DB 설정이 없습니다." });
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return json(403, { ok: false, error: "forbidden" });
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!token) return json(401, { ok: false, error: "로그인이 필요합니다." });
  const { data: u, error: ue } = await db().auth.getUser(token);
  if (ue || !u?.user) return json(401, { ok: false, error: "로그인이 만료되었습니다. 다시 로그인하세요." });
  const { data: adm } = await db().from("jp_admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
  if (!adm) return json(403, { ok: false, error: "관리자만 사용할 수 있습니다." });

  const { action } = (await req.json().catch(() => ({}))) as { action?: string };
  const config = sheetConfigured();

  if (action === "check") {
    const now = new Date();
    const id = `connection-test-${now.toISOString().replace(/\D/g, "").slice(0, 14)}`;
    const r = await postRowToSheet({ name: "(연결 확인용 행 · 지워도 됩니다)", is_test: true, items: [], attachments: [] }, id, now);
    return json(200, { ok: r.ok, config, error: r.error });
  }

  if (action === "sync") {
    // 테스트가 아닌 문의를 오래된 순으로 보낸다. 시트에 이미 있는 접수 ID 는 Apps Script 가 건너뛴다.
    const { data, error } = await db().from(TABLE_JP).select("*").eq("is_test", false).order("created_at", { ascending: true }).limit(300);
    if (error) return json(500, { ok: false, error: error.message });
    let added = 0, duplicate = 0, failed = 0; let firstError: string | undefined;
    const started = Date.now();
    for (const row of data ?? []) {
      if (Date.now() - started > 50_000) break; // 시간 제한 안에서 끝내고, 남은 건 다시 누르면 이어서 처리
      const r = await postRowToSheet(row, String(row.id), new Date(String(row.created_at)));
      if (r.ok) { if (r.duplicate) duplicate++; else added++; } else { failed++; firstError ??= r.error; if (failed >= 3) break; }
    }
    const total = data?.length ?? 0;
    return json(200, { ok: failed === 0, config, total, added, duplicate, failed, remaining: Math.max(0, total - added - duplicate - failed), error: firstError });
  }
  return json(400, { ok: false, error: "unknown action" });
}
