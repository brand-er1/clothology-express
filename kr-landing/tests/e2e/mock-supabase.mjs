// e2e 用の最小 Supabase モック (PostgREST / Storage / Auth) + Meta CAPI・通知 Webhook の受け口。
// RLS の挙動(service_role は全権、管理者は閲覧と status/admin_memo 更新のみ、それ以外は 0 件)も再現する。
import { fakeSpreadsheet, loadAppsScript } from "./fake-apps-script.mjs";
import http from "node:http";
import { randomUUID } from "node:crypto";

export const KEYS = { anon: "anon-test-key", service: "service-test-key" };
export const SHEET_SECRET = "sheet-secret-e2e";
export const USERS = {
  admin: { id: "11111111-1111-4111-8111-111111111111", email: "admin@brander.test", password: "admin-pass-123" },
  staff: { id: "22222222-2222-4222-8222-222222222222", email: "staff@brander.test", password: "staff-pass-123" }
};
const ADMINS = new Set([USERS.admin.id]);
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201e2b7a9a80000000049454e44ae426082", "hex");

export function startMock(port) {
  const state = { rows: [], files: new Map(), capi: [], hooks: [], patches: [], failInsert: false, log: [] };
  // 구글 시트: 「Brand-er 잠재고객」을 흉내 낸 가짜 스프레드시트(메타 잠재고객 탭 포함) 위에서 Code.gs 를 실제로 실행
  const meta = [["id", "created_time", "full_name", "phone_number", "lead_status"], ["l:1347793430825612", "2026-07-02T22:12:58-05:00", "기존고객", "p:+821012345678", "CREATED"]];
  const book = fakeSpreadsheet([["7~12월 최종", meta]]); state.metaOriginal = JSON.stringify(meta);
  const doPost = loadAppsScript({ secret: SHEET_SECRET, ss: book.ss }); state.book = book; const echo = new Map();
  const tokens = new Map(); // access_token -> user

  const who = (req) => {
    const t = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    if (t === KEYS.service) return { role: "service" };
    const u = tokens.get(t);
    if (u) return { role: ADMINS.has(u.id) ? "admin" : "user", user: u };
    return { role: "anon" };
  };
  const body = (req) => new Promise((r) => { const c = []; req.on("data", (d) => c.push(d)); req.on("end", () => r(Buffer.concat(c))); });
  const send = (res, status, data, headers = {}) => {
    res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "content-range", ...headers });
    res.end(data === undefined ? "" : Buffer.isBuffer(data) ? data : JSON.stringify(data));
  };

  function filter(rows, params) {
    let out = rows;
    for (const [k, v] of params) {
      if (["select", "order", "limit", "offset", "columns"].includes(k)) continue;
      if (k === "or") {
        const conds = v.replace(/^\(|\)$/g, "").split(",").map((c) => { const [col, op, ...rest] = c.split("."); return { col, op, val: rest.join(".") }; });
        out = out.filter((r) => conds.some(({ col, op, val }) => op === "ilike" && String(r[col] ?? "").toLowerCase().includes(val.replace(/%/g, "").toLowerCase())));
        continue;
      }
      const [op, ...rest] = v.split("."); const val = rest.join(".");
      out = out.filter((r) => {
        const x = r[k];
        if (op === "eq") return String(x) === val;
        if (op === "gte") return String(x) >= val;
        if (op === "gt") return String(x) > val;
        if (op === "lt") return String(x) < val;
        if (op === "is") return val === "null" ? x == null : String(x) === val;
        if (op === "not") return rest[0] === "is" && rest[1] === "null" ? x != null : true;
        return true;
      });
    }
    const order = params.get("order");
    if (order) { const [col, dir] = order.split("."); out = [...out].sort((a, b) => (a[col] < b[col] ? -1 : 1) * (dir === "desc" ? -1 : 1)); }
    return out;
  }
  const pick = (r, select) => { if (!select || select === "*") return r; const o = {}; for (const c of select.split(",")) o[c] = r[c]; return o; };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    const p = url.pathname; const who_ = who(req);
    state.log.push(`${req.method} ${p}${url.search} [${who_.role}]`);
    if (req.method === "OPTIONS") return send(res, 204);

    // ---- Auth
    if (p === "/auth/v1/token") {
      const b = JSON.parse((await body(req)).toString() || "{}");
      const u = Object.values(USERS).find((x) => x.email === b.email && x.password === b.password);
      if (!u) return send(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials", code: "invalid_credentials" });
      const at = "at-" + randomUUID(); const user = { id: u.id, email: u.email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
      tokens.set(at, user);
      return send(res, 200, { access_token: at, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "rt-" + at, user });
    }
    if (p === "/auth/v1/user") return who_.user ? send(res, 200, who_.user) : send(res, 401, { message: "no user" });
    if (p === "/auth/v1/logout") return send(res, 204);

    // ---- REST
    if (p.startsWith("/rest/v1/")) {
      const table = p.split("/")[3]; const params = url.searchParams;
      const wantsObj = (req.headers.accept ?? "").includes("vnd.pgrst.object");
      const countExact = (req.headers.prefer ?? "").includes("count=exact");
      if (p === "/rest/v1/rpc/kr_landing_metrics") {
        if(who_.role!=="service") return send(res,403,{message:"denied"});
        const inquiries=state.rows.filter(r=>!r.is_test);
        return send(res,200,{updatedAt:new Date().toISOString(),firstTrackedAt:null,dau:0,wau:0,mau:0,sessions:0,views:0,avgSeconds:null,allInquiries:inquiries.length,newInquiries:inquiries.filter(r=>r.status==="new").length,todayInquiries:inquiries.length,periodInquiries:inquiries.length,daily:[],devices:{},sources:{}});
      }
      if(p === "/rest/v1/rpc/kr_landing_record_visit") {
        if(who_.role!=="service") return send(res,403,{message:"denied"});
        return send(res,204);
      }
      if (table === "jp_admins") {
        const rows = who_.role === "service" ? [...ADMINS].map((id) => ({ user_id: id })) : who_.user && ADMINS.has(who_.user.id) ? [{ user_id: who_.user.id }] : [];
        const f = filter(rows, params).map((r) => pick(r, params.get("select")));
        return wantsObj ? (f[0] ? send(res, 200, f[0]) : send(res, 406, { code: "PGRST116", message: "0 rows" })) : send(res, 200, f);
      }
      if (table !== "kr_inquiries") return send(res, 404, { message: "no table" });
      const visible = who_.role === "service" || who_.role === "admin" ? state.rows : [];
      if (req.method === "GET" || req.method === "HEAD") {
        const all = filter(visible, params);
        const offset = Number(params.get("offset") ?? 0); const limit = params.get("limit") ? Number(params.get("limit")) : all.length;
        const page = all.slice(offset, offset + limit).map((r) => pick(r, params.get("select")));
        const headers = countExact ? { "content-range": `${offset}-${offset + page.length - 1}/${all.length}` } : {};
        if (req.method === "HEAD") return send(res, 200, undefined, headers);
        if (wantsObj) return page.length === 1 ? send(res, 200, page[0], headers) : send(res, 406, { code: "PGRST116", message: "rows != 1" });
        return send(res, 200, page, headers);
      }
      if (req.method === "POST") {
        if (who_.role !== "service") return send(res, 401, { code: "42501", message: "permission denied for table kr_inquiries" });
        if (state.failInsert) return send(res, 500, { code: "XX000", message: "simulated failure" });
        const row = JSON.parse((await body(req)).toString());
        if (state.rows.some((r) => r.submission_key === row.submission_key)) return send(res, 409, { code: "23505", message: "duplicate key" });
        const full = { id: randomUUID(), created_at: new Date().toISOString(), status: "new", admin_memo: null, status_updated_at: null, updated_by: null, capi_sent_at: null, notified_at: null, ...row };
        state.rows.push(full);
        const out = pick(full, params.get("select"));
        return send(res, 201, wantsObj ? out : [out]);
      }
      if (req.method === "PATCH") {
        const patch = JSON.parse((await body(req)).toString());
        if (who_.role === "anon" || who_.role === "user") return send(res, 200, wantsObj ? undefined : []);
        if (who_.role === "admin" && Object.keys(patch).some((k) => !["status", "admin_memo"].includes(k))) return send(res, 401, { code: "42501", message: "permission denied" });
        const hit = filter(state.rows, params);
        for (const r of hit) { Object.assign(r, patch); if (who_.role === "admin") { r.updated_by = who_.user.id; if ("status" in patch) r.status_updated_at = new Date().toISOString(); } }
        state.patches.push({ role: who_.role, patch, n: hit.length });
        const out = hit.map((r) => pick(r, params.get("select")));
        return wantsObj ? send(res, 200, out[0]) : send(res, 200, out);
      }
      if (req.method === "DELETE") return send(res, 401, { code: "42501", message: "permission denied" });
    }

    // ---- Storage
    if (p.startsWith("/storage/v1/object/sign/")) {
      if (req.method === "POST") {
        if (who_.role !== "admin" && who_.role !== "service") return send(res, 400, { message: "not allowed" });
        const b = JSON.parse((await body(req)).toString()); const bucket = p.split("/")[5];
        return send(res, 200, b.paths.map((path) => ({ path, signedURL: `/object/sign/${bucket}/${path}?token=t`, error: state.files.has(path) ? null : "not found" })));
      }
      return send(res, 200, PNG, { "content-type": "image/png" });
    }
    if (p.startsWith("/storage/v1/object/")) {
      const [, , , , bucket, ...rest] = p.split("/"); const path = decodeURIComponent(rest.join("/"));
      if (req.method === "POST" || req.method === "PUT") {
        if (who_.role !== "service") return send(res, 403, { message: "new row violates row-level security policy" });
        state.files.set(path, { bucket, bytes: await body(req), type: req.headers["content-type"] });
        return send(res, 200, { Key: `${bucket}/${path}` });
      }
      if (req.method === "DELETE") {
        const b = JSON.parse((await body(req)).toString() || "{}");
        for (const x of b.prefixes ?? []) state.files.delete(x);
        return send(res, 200, []);
      }
    }

    // ---- Meta CAPI / 通知 Webhook
    if (p.startsWith("/graph/")) { state.capi.push({ path: p, query: Object.fromEntries(url.searchParams), body: JSON.parse((await body(req)).toString()) }); return send(res, 200, { events_received: 1 }); }
    if (p === "/sheet" && req.method === "POST") { const t = randomUUID(); echo.set(t, doPost((await body(req)).toString())); res.writeHead(302, { location: `/sheet-echo?t=${t}` }); return res.end(); }
    if (p === "/sheet-echo") { const t = new URL(req.url, "http://x").searchParams.get("t"); return send(res, 200, echo.get(t) ?? { ok: false }); }
    if (p === "/hook") { state.hooks.push(JSON.parse((await body(req)).toString())); return send(res, 200, { ok: true }); }
    send(res, 404, { message: "not mocked: " + p });
  });
  return new Promise((r) => server.listen(port, "127.0.0.1", () => r({ state, close: () => new Promise((c) => server.close(c)) })));
}
