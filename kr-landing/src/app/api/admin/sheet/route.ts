// 관리자 전용: 구글 시트 연결 확인 / 기존 문의를 시트로 보내기. 로그인한 관리자(jp_admins)만 사용할 수 있다.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/server/supabase-deps";
import { isDbConfigured } from "@/lib/server/env";
import { postRowToSheet, sheetConfigured, readSheetIds } from "@/lib/server/sheet";
import { TABLE } from "@/lib/inquiry";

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

  const { action, cursor } = (await req.json().catch(() => ({}))) as { action?: string; cursor?: string };
  const config = sheetConfigured();

  if (action === "check") {
    const now = new Date();
    const id = `connection-test-${now.toISOString().replace(/\D/g, "").slice(0, 14)}`;
    const r = await postRowToSheet({ name: "(연결 확인용 행 · 지워도 됩니다)", is_test: true, items: [], attachments: [] }, id, now);
    return json(200, { ok: r.ok, config, error: r.error });
  }

  if (action === "audit") {
    const result = await readSheetIds();
    if (!result.ok) return json(200,{ok:false,config,error:result.error});
    const sheetIds = new Set(result.ids.map((id)=>id.toLowerCase()));
    let total=0, matched=0, last="";
    const missingRows: {id:string; created_at:string}[] = [];
    for (;;) {
      let q = db().from(TABLE).select("id,created_at").eq("is_test",false).order("id",{ascending:true}).limit(500);
      if (last) q=q.gt("id",last);
      const {data,error}=await q;
      if (error) return json(503,{ok:false,config,error:"상담 DB 조회 실패"});
      if (!data?.length) break;
      for (const row of data) {
        total++;
        if (sheetIds.has(String(row.id).toLowerCase())) matched++;
        else missingRows.push({id:String(row.id),created_at:String(row.created_at)});
      }
      last=String(data[data.length-1].id);
      if (data.length<500) break;
    }
    return json(200,{ok:true,config,total,matched,missing:total-matched,missingRows:missingRows.slice(0,100),checkedAt:new Date().toISOString()});
  }
  if (action === "sync") {
    // 기존 idempotent 웹훅으로 접수 ID를 대조하며 실제 누락만 넣는다.
    // 안정적인 ID 커서로 페이지를 넘겨 300건 이상의 문의도 전부 확인한다.
    const batch = 15;
    if (cursor && !/^[0-9a-f-]{36}$/i.test(cursor)) return json(400,{ok:false,error:"잘못된 커서"});
    const {count,error:countError}=await db().from(TABLE).select("id",{head:true,count:"exact"}).eq("is_test",false);
    if (countError) return json(503,{ok:false,error:"상담 DB 건수 조회 실패"});
    let q=db().from(TABLE).select("*").eq("is_test",false).order("id",{ascending:true}).limit(batch+1);
    if(cursor) q=q.gt("id",cursor);
    const {data,error}=await q;
    if(error) return json(503,{ok:false,error:"상담 DB 조회 실패"});
    let added=0,duplicate=0,failed=0,processed=0; let firstError:string|undefined; let last=cursor;
    const started=Date.now();
    for (const row of (data??[]).slice(0,batch)) {
      if (Date.now()-started>35000) break;
      const r=await postRowToSheet(row,String(row.id),new Date(String(row.created_at)));
      processed++;last=String(row.id);
      if(r.ok) {if(r.duplicate) duplicate++;else added++;}
      else {failed++;firstError??=r.error;if(failed>=3) break;}
    }
    const more=(data?.length??0)>processed;
    return json(200,{ok:failed===0,config,total:count??0,added,duplicate,failed,remaining:more?1:0,nextCursor:more?last:null,error:firstError,checkedAt:new Date().toISOString()});
  }
  return json(400, { ok: false, error: "unknown action" });
}
