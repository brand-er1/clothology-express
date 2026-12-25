"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { siteConfig } from "@/lib/config";
import { BUDGETS, ALL_TYPES, QUANTITIES, STATUSES, TABLE, UPLOAD_BUCKET } from "@/lib/inquiry";
import { toCsv, type InquiryRow } from "@/lib/admin-csv";
import { AnalyticsPanel } from "./AnalyticsPanel";

const PAGE = 50;
const label = <T extends readonly { value: string }[]>(list: T, v: string | null, key: "label" | "admin" = "label") =>
  (list.find((x) => x.value === v) as Record<string, string> | undefined)?.[key] ?? v ?? "";
const fmt = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", year: "2-digit", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
/** PostgREST or() 필터 문법을 깨는 문자를 제거 */
const cleanQ = (q: string) => q.replace(/[,()%*\\:"']/g, " ").trim().slice(0, 60);

let sb: SupabaseClient | null = null;
const client = () => (sb ??= createClient(siteConfig.supabaseUrl, siteConfig.supabaseAnonKey, { auth: { persistSession: true, storageKey: "brander-kr-admin", autoRefreshToken: true } }));

type Filters = { status: string; type: string; q: string; from: string; to: string; campaign: string; showTest: boolean };
const EMPTY: Filters = { status: "", type: "", q: "", from: "", to: "", campaign: "", showTest: false };

export function AdminApp() {
  const configured = Boolean(siteConfig.supabaseUrl && siteConfig.supabaseAnonKey);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!configured) { setReady(true); return; }
    const c = client();
    c.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = c.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [configured]);

  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    client().from("jp_admins").select("user_id").eq("user_id", session.user.id).maybeSingle()
      .then(({ data, error }) => setIsAdmin(!error && Boolean(data)));
  }, [session]);

  if (!configured) return <Shell><p className="text-[14px]">Supabase 환경변수(NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)가 설정되지 않았습니다. README의 설정 절차를 확인하세요.</p></Shell>;
  if (!ready) return <Shell><p className="text-[14px] text-sub">불러오는 중…</p></Shell>;
  if (!session) return <Shell><Login /></Shell>;
  if (isAdmin === null) return <Shell><p className="text-[14px] text-sub">권한 확인 중…</p></Shell>;
  if (!isAdmin) return (
    <Shell>
      <p className="text-[14px]">이 계정({session.user.email})은 관리자로 등록되어 있지 않습니다. README의 「관리자 등록」 SQL로 jp_admins 테이블에 추가해야 합니다(일본 랜딩과 관리자 목록을 함께 씁니다).</p>
      <button className="btn-outline mt-6" onClick={() => client().auth.signOut()}>로그아웃</button>
    </Shell>
  );
  return <Dashboard email={session.user.email ?? ""} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-ivory">
      <div className="mx-auto max-w-[420px] px-5 py-20">
        <p className="font-en text-[13px] font-bold tracking-[0.1em]">BRAND-ER KR · ADMIN</p>
        <h1 className="mt-2 text-[22px] font-bold">한국 랜딩 상담 신청 관리</h1>
        <div className="mt-8 border border-ink bg-white p-6">{children}</div>
      </div>
    </main>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr("");
      const { error } = await client().auth.signInWithPassword({ email, password: pw });
      setBusy(false);
      if (error) setErr("로그인에 실패했습니다. 이메일·비밀번호를 확인하세요.");
    }}>
      <label className="block text-[13px] font-bold" htmlFor="ad-email">이메일</label>
      <input id="ad-email" type="email" autoComplete="username" required className="field mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label className="mt-4 block text-[13px] font-bold" htmlFor="ad-pw">비밀번호</label>
      <input id="ad-pw" type="password" autoComplete="current-password" required className="field mt-1" value={pw} onChange={(e) => setPw(e.target.value)} />
      {err && <p role="alert" className="mt-3 text-[13px] text-burgundy">{err}</p>}
      <button className="btn-primary mt-6 w-full" disabled={busy}>{busy ? "확인 중…" : "로그인"}</button>
    </form>
  );
}

function applyFilters<Q extends { eq: Function; gte: Function; lt: Function; or: Function }>(q: Q, f: Filters): Q {
  let x: any = q;
  if (!f.showTest) x = x.eq("is_test", false);
  if (f.status) x = x.eq("status", f.status);
  if (f.type) x = x.eq("production_type", f.type);
  if (f.campaign) x = x.eq("utm_campaign", f.campaign);
  if (f.from) x = x.gte("created_at", new Date(`${f.from}T00:00:00+09:00`).toISOString());
  if (f.to) x = x.lt("created_at", new Date(new Date(`${f.to}T00:00:00+09:00`).getTime() + 86400000).toISOString());
  const s = cleanQ(f.q);
  if (s) x = x.or(["name", "email", "company", "phone", "kakao_id", "instagram"].map((c) => `${c}.ilike.%${s}%`).join(","));
  return x;
}

function Dashboard({ email }: { email: string }) {
  const [f, setF] = useState<Filters>(EMPTY);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [rows, setRows] = useState<InquiryRow[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sel, setSel] = useState<InquiryRow | null>(null);
  const [tab, setTab] = useState<"overview" | "list" | "report" | "sheet">("overview");
  const [campaigns, setCampaigns] = useState<string[]>([]);

  const getToken = useCallback(async () => (await client().auth.getSession()).data.session?.access_token ?? "", []);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    const q = applyFilters(client().from(TABLE).select("*", { count: "exact" }), f)
      .order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    const { data, error, count } = await q;
    setLoading(false);
    if (error) { setError(`불러오기 실패: ${error.message}`); return; }
    setRows((data ?? []) as InquiryRow[]); setCount(count ?? 0);
  }, [f, page]);
  useEffect(() => { load(); }, [load]);
  // 알림 메시지의 /admin?id=… 링크로 들어오면 해당 신청을 바로 연다
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
    client().from(TABLE).select("*").eq("id", id).maybeSingle().then(({ data }) => { if (data) { setSel(data as InquiryRow); setTab("list"); } });
  }, []);
  useEffect(() => {
    client().from(TABLE).select("utm_campaign").not("utm_campaign", "is", null).limit(2000)
      .then(({ data }) => setCampaigns([...new Set((data ?? []).map((r: { utm_campaign: string }) => r.utm_campaign))].sort()));
  }, []);

  const exportCsv = async () => {
    const all: InquiryRow[] = [];
    for (let i = 0; i < 20; i++) {
      const { data, error } = await applyFilters(client().from(TABLE).select("*"), f).order("created_at", { ascending: false }).range(i * 1000, i * 1000 + 999);
      if (error) { alert(`CSV 생성 실패: ${error.message}`); return; }
      all.push(...((data ?? []) as InquiryRow[]));
      if (!data || data.length < 1000) break;
    }
    const blob = new Blob(["﻿" + toCsv(all)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `brander-kr-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  };

  const onSaved = (r: InquiryRow) => { setRows((xs) => xs.map((x) => (x.id === r.id ? r : x))); setSel(r); };
  const pages = Math.max(1, Math.ceil(count / PAGE));

  return (
    <main className="min-h-screen bg-paper text-[13px]">
      <header className="sticky top-0 z-20 border-b border-ink bg-white">
        <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 md:px-6">
          <p className="font-en text-[13px] font-bold tracking-[0.08em]">BRAND-ER KR · 운영 관리</p>
          <nav className="flex gap-1">
            {(["overview", "list", "report", "sheet"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 ${tab === t ? "bg-ink text-white" : "text-sub hover:text-ink"}`}>{t === "overview" ? "대시보드" : t === "list" ? "문의 목록" : t === "report" ? "광고 소재별 분석" : "구글 시트"}</button>)}
          </nav>
          <span className="ml-auto hidden text-sub sm:inline">{email}</span>
          <button className="border border-line px-3 py-1.5 hover:border-ink" onClick={() => client().auth.signOut()}>로그아웃</button>
        </div>
      </header>

      {(tab === "list" || tab === "report") && <form className="flex flex-wrap items-end gap-3 border-b border-line bg-ivory px-4 py-4 md:px-6" onSubmit={(e) => { e.preventDefault(); setPage(0); setF(draft); }}>
        <Field label="검색 (이름·전화·이메일·회사·카톡·IG)"><input className="field min-h-[38px] w-[220px] py-1.5 text-[13px]" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} /></Field>
        <Field label="상태"><Select value={draft.status} onChange={(v) => setDraft({ ...draft, status: v })} opts={STATUSES.map((s) => [s.value, s.admin])} /></Field>
        <Field label="제작 방식"><Select value={draft.type} onChange={(v) => setDraft({ ...draft, type: v })} opts={ALL_TYPES.map((s) => [s.value, s.admin])} /></Field>
        <Field label="캠페인(utm_campaign)"><Select value={draft.campaign} onChange={(v) => setDraft({ ...draft, campaign: v })} opts={campaigns.map((c) => [c, c])} /></Field>
        <Field label="시작일(KST)"><input type="date" className="field min-h-[38px] py-1.5 text-[13px]" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} /></Field>
        <Field label="종료일(KST)"><input type="date" className="field min-h-[38px] py-1.5 text-[13px]" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} /></Field>
        <label className="flex items-center gap-1.5 pb-2"><input type="checkbox" checked={draft.showTest} onChange={(e) => setDraft({ ...draft, showTest: e.target.checked })} />테스트 포함</label>
        <button className="bg-ink px-4 py-2 font-bold text-white">조회</button>
        <button type="button" className="border border-line px-3 py-2" onClick={() => { setDraft(EMPTY); setF(EMPTY); setPage(0); }}>초기화</button>
        <button type="button" className="ml-auto border border-ink px-3 py-2 font-bold" onClick={exportCsv}>CSV 다운로드</button>
      </form>}

      {tab === "overview" ? <AnalyticsPanel getToken={getToken} onInquiries={()=>setTab("list")} onSheet={()=>setTab("sheet")} /> : tab === "sheet" ? <SheetPanel /> : tab === "report" ? <Report f={f} /> : (
        <div className="grid lg:grid-cols-[1fr_440px]">
          <section className="min-w-0">
            <p className="px-4 py-3 text-sub md:px-6">{loading ? "불러오는 중…" : `총 ${count}건`}{error && <span className="ml-3 text-burgundy">{error}</span>}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse">
                <thead><tr className="border-y border-ink bg-white text-left">
                  {["접수일시", "상태", "이름 / 회사", "제작 방식", "아이템", "수량", "예산", "연락처", "유입"].map((h) => <th key={h} className="px-3 py-2 font-bold">{h}</th>)}
                </tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={`cursor-pointer border-b border-line align-top hover:bg-ivory ${sel?.id === r.id ? "bg-burgundy-soft" : ""}`} onClick={() => setSel(r)}>
                      <td className="whitespace-nowrap px-3 py-2.5">{fmt(r.created_at)}{r.is_test && <span className="ml-1 bg-[#1f5f99] px-1 text-[10px] text-white">TEST</span>}</td>
                      <td className="whitespace-nowrap px-3 py-2.5"><StatusBadge s={r.status} /></td>
                      <td className="px-3 py-2.5"><b>{r.name}</b>{r.company && <span className="block text-sub">{r.company}</span>}</td>
                      <td className="px-3 py-2.5">{label(ALL_TYPES, r.production_type, "admin")}</td>
                      <td className="px-3 py-2.5">{(r.items ?? []).join(", ")}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{label(QUANTITIES, r.quantity)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{label(BUDGETS, r.budget)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{r.phone}{r.kakao_id && <span className="block text-sub">카톡 {r.kakao_id}</span>}</td>
                      <td className="px-3 py-2.5 text-sub">{r.traffic_source}{r.utm_content && <span className="block">{r.utm_content}</span>}</td>
                    </tr>
                  ))}
                  {!loading && rows.length === 0 && <tr><td colSpan={9} className="px-3 py-10 text-center text-sub">문의가 없습니다.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-3 px-4 py-4 md:px-6">
              <button disabled={page === 0} className="border border-line px-3 py-1.5 disabled:opacity-40" onClick={() => setPage(page - 1)}>이전</button>
              <span>{page + 1} / {pages}</span>
              <button disabled={page + 1 >= pages} className="border border-line px-3 py-1.5 disabled:opacity-40" onClick={() => setPage(page + 1)}>다음</button>
            </div>
          </section>
          <aside className="border-l border-line bg-white lg:sticky lg:top-14 lg:h-[calc(100vh-56px)] lg:overflow-y-auto">
            {sel ? <Detail key={sel.id} row={sel} onSaved={onSaved} onClose={() => setSel(null)} /> : <p className="p-6 text-sub">목록에서 문의를 선택하세요.</p>}
          </aside>
        </div>
      )}
    </main>
  );
}

function Field({ label: l, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid gap-1 text-[11px] font-bold text-sub">{l}{children}</label>;
}
function Select({ value, onChange, opts }: { value: string; onChange: (v: string) => void; opts: [string, string][] }) {
  return (
    <select className="field min-h-[38px] w-auto py-1.5 pr-8 text-[13px]" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">전체</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
}
function StatusBadge({ s }: { s: string }) {
  const tone: Record<string, string> = { new: "bg-burgundy text-white", contacted: "bg-[#e9e3d8]", in_progress: "bg-[#dfe8f2]", quoted: "bg-[#f2ead6]", contracted: "bg-[#dcecdf]", closed: "bg-[#eeeeee] text-sub" };
  return <span className={`inline-block px-2 py-0.5 text-[12px] font-bold ${tone[s] ?? ""}`}>{label(STATUSES, s, "admin")}</span>;
}

function Detail({ row, onSaved, onClose }: { row: InquiryRow; onSaved: (r: InquiryRow) => void; onClose: () => void }) {
  const [status, setStatus] = useState(row.status);
  const [memo, setMemo] = useState(row.admin_memo ?? "");
  const [msg, setMsg] = useState("");
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const paths = (row.attachments ?? []).map((a) => a.path);
    if (!paths.length) return;
    client().storage.from(UPLOAD_BUCKET).createSignedUrls(paths, 600).then(({ data }) => {
      const m: Record<string, string> = {};
      (data ?? []).forEach((d) => { if (d.signedUrl && d.path) m[d.path] = d.signedUrl; });
      setUrls(m);
    });
  }, [row]);
  const save = async () => {
    setMsg("저장 중…");
    const { data, error } = await client().from(TABLE).update({ status, admin_memo: memo || null }).eq("id", row.id).select("*").single();
    if (error) { setMsg(`저장 실패: ${error.message}`); return; }
    setMsg("저장했습니다."); onSaved(data as InquiryRow);
  };
  const dirty = status !== row.status || memo !== (row.admin_memo ?? "");
  const rowsDl: [string, React.ReactNode][] = [
    ["접수일시", `${fmt(row.created_at)} (KST)`], ["이름", row.name], ["브랜드·회사", row.company], ["전화", <a key="t" className="underline" href={`tel:${row.phone}`}>{row.phone}</a>],
    ["이메일", row.email ? <a key="m" className="underline" href={`mailto:${row.email}`}>{row.email}</a> : null], ["카카오톡 ID", row.kakao_id], ["Instagram", row.instagram],
    ["제작 방식", label(ALL_TYPES, row.production_type, "admin")], ["아이템", (row.items ?? []).join(", ")],
    ["수량", label(QUANTITIES, row.quantity)], ["예산", label(BUDGETS, row.budget)], ["희망 납기", row.desired_delivery],
    ["유입 경로", row.traffic_source], ["utm_source / medium", [row.utm_source, row.utm_medium].filter(Boolean).join(" / ")],
    ["utm_campaign", row.utm_campaign], ["utm_content (소재)", row.utm_content], ["utm_term", row.utm_term], ["fbclid", row.fbclid ? `${row.fbclid.slice(0, 24)}…` : null],
    ["랜딩 URL", row.landing_url], ["리퍼러", row.referrer], ["추적 동의", row.tracking_consent ? "동의" : "미동의"],
    ["CAPI 전송", row.capi_sent_at ? fmt(row.capi_sent_at) : "-"], ["알림 발송", row.notified_at ? fmt(row.notified_at) : "-"],
    ["상태 변경", row.status_updated_at ? fmt(row.status_updated_at) : "-"], ["접수 ID", row.id]
  ];
  return (
    <div className="p-5">
      <div className="flex items-center justify-between"><h2 className="text-[16px] font-bold">{row.name} 님 문의</h2><button onClick={onClose} className="text-sub" aria-label="닫기">✕</button></div>
      <div className="mt-4 grid gap-3 border border-ink p-4">
        <label className="grid gap-1 font-bold">상태
          <select className="field min-h-[38px] py-1.5 text-[13px]" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.admin}</option>)}</select>
        </label>
        <label className="grid gap-1 font-bold">담당자 메모
          <textarea rows={4} maxLength={4000} className="field text-[13px] leading-relaxed" value={memo} onChange={(e) => setMemo(e.target.value)} />
        </label>
        <div className="flex items-center gap-3"><button disabled={!dirty} onClick={save} className="bg-burgundy px-4 py-2 font-bold text-white disabled:opacity-40">저장</button><span className="text-sub" role="status">{msg}</span></div>
      </div>
      {row.message && <div className="mt-5"><p className="font-bold">요청 사항</p><p className="mt-1 whitespace-pre-wrap bg-ivory p-3 leading-relaxed">{row.message}</p></div>}
      {(row.attachments ?? []).length > 0 && (
        <div className="mt-5"><p className="font-bold">첨부 이미지 (링크 10분 유효)</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {row.attachments.map((a) => urls[a.path]
              ? <a key={a.path} href={urls[a.path]} target="_blank" rel="noopener noreferrer" className="block border border-line">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={urls[a.path]} alt={a.name} className="aspect-square w-full object-cover" /></a>
              : <span key={a.path} className="flex aspect-square items-center justify-center border border-line text-[11px] text-sub">{a.name}</span>)}
          </div>
        </div>
      )}
      <dl className="mt-5 grid grid-cols-[7.5em_1fr] gap-x-3 gap-y-1.5 border-t border-line pt-4">
        {rowsDl.map(([k, v]) => <div key={k} className="contents"><dt className="text-sub">{k}</dt><dd className="break-all">{v || "-"}</dd></div>)}
      </dl>
    </div>
  );
}

function Report({ f }: { f: Filters }) {
  const [data, setData] = useState<Pick<InquiryRow, "utm_source" | "utm_campaign" | "utm_content" | "status" | "production_type">[]>([]);
  const [by, setBy] = useState<"utm_content" | "utm_campaign" | "utm_source">("utm_content");
  useEffect(() => {
    applyFilters(client().from(TABLE).select("utm_source,utm_campaign,utm_content,status,production_type"), f).limit(10000)
      .then(({ data }) => setData((data ?? []) as typeof data & []));
  }, [f]);
  const groups = useMemo(() => {
    const m = new Map<string, { n: number; contracted: number; quoted: number; types: Record<string, number> }>();
    for (const r of data) {
      const k = (r[by] as string | null) || "(없음)";
      const g = m.get(k) ?? { n: 0, contracted: 0, quoted: 0, types: {} };
      g.n++; if (r.status === "contracted") g.contracted++; if (r.status === "quoted" || r.status === "contracted") g.quoted++;
      g.types[r.production_type] = (g.types[r.production_type] ?? 0) + 1;
      m.set(k, g);
    }
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n);
  }, [data, by]);
  return (
    <section className="px-4 py-5 md:px-6">
      <div className="flex items-center gap-2">
        <span className="font-bold">기준</span>
        {(["utm_content", "utm_campaign", "utm_source"] as const).map((k) => <button key={k} onClick={() => setBy(k)} className={`border px-3 py-1.5 ${by === k ? "border-ink bg-ink text-white" : "border-line"}`}>{k === "utm_content" ? "소재(utm_content)" : k === "utm_campaign" ? "캠페인" : "소스"}</button>)}
        <span className="ml-auto text-sub">현재 필터 기준 {data.length}건 · 광고 링크에 utm_content={"{{ad.name}}"} 를 넣어야 소재별로 구분됩니다.</span>
      </div>
      <table className="mt-4 w-full min-w-[720px] border-collapse">
        <thead><tr className="border-y border-ink text-left"><th className="px-3 py-2">{by}</th><th className="px-3 py-2 text-right">문의</th><th className="px-3 py-2 text-right">견적 이상</th><th className="px-3 py-2 text-right">계약</th><th className="px-3 py-2 text-right">계약률</th><th className="px-3 py-2">제작 방식 분포</th></tr></thead>
        <tbody>{groups.map(([k, g]) => (
          <tr key={k} className="border-b border-line"><td className="px-3 py-2 break-all">{k}</td><td className="px-3 py-2 text-right font-bold">{g.n}</td><td className="px-3 py-2 text-right">{g.quoted}</td><td className="px-3 py-2 text-right">{g.contracted}</td><td className="px-3 py-2 text-right">{((g.contracted / g.n) * 100).toFixed(1)}%</td>
            <td className="px-3 py-2 text-sub">{Object.entries(g.types).map(([t, n]) => `${label(ALL_TYPES, t, "admin")} ${n}`).join(" · ")}</td></tr>
        ))}{groups.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-sub">데이터가 없습니다.</td></tr>}</tbody>
      </table>
    </section>
  );
}


type SheetOut = { ok: boolean; config?: { url: boolean; secret: boolean }; error?: string; total?: number; added?: number; duplicate?: number; failed?: number; remaining?: number; nextCursor?: string|null; matched?:number; missing?:number; missingRows?:{id:string;created_at:string}[]; checkedAt?:string };
function SheetPanel() {
  const [busy, setBusy] = useState("");
  const [out, setOut] = useState<{ kind: string; r: SheetOut } | null>(null);
  const run = async (action: "check" | "sync" | "audit") => {
    setBusy(action); setOut(null);
    let added=0,duplicate=0,failed=0,cursor:string|undefined;
    try {
      const { data } = await client().auth.getSession();
      do {
        const res = await fetch("/api/admin/sheet", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ action,cursor }) });
        const r = (await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }))) as SheetOut;
        if(action==="sync"){
          added+=r.added??0;duplicate+=r.duplicate??0;failed+=r.failed??0;
          setOut({kind:action,r:{...r,added,duplicate,failed,ok:r.ok&&failed===0,remaining:Math.max(0,(r.total??0)-added-duplicate-failed)}});
          if(!r.ok||!r.nextCursor||r.nextCursor===cursor) break;
          cursor=r.nextCursor;
        }else {setOut({kind:action,r});break;}
      } while(action==="sync");
    } catch (e) { setOut({ kind: action, r: { ok: false, error: String(e), added,duplicate,failed } }); }
    setBusy("");
  };
  const r = out?.r;
  return (
    <section className="max-w-[760px] px-4 py-6 text-[14px] leading-relaxed md:px-6">
      <h2 className="text-[22px] font-bold">구글 시트 누락 검증</h2>
      <p className="mt-2 text-sub">새 상담 신청은 저장 직후 「Brand-er 잠재고객」 시트의 「한국 랜딩 상담신청」 탭 맨 아래에 자동으로 추가됩니다. 접수 ID를 기준으로 실제 한국 문의만 대조합니다. 테스트 문의와 다른 탭은 제외합니다.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button disabled={!!busy} onClick={() => run("audit")} className="rounded-lg bg-burgundy px-4 py-2 font-bold text-white disabled:opacity-50">{busy === "audit" ? "대조 중…" : "누락 확인 (읽기 전용)"}</button>
        <button disabled={!!busy} onClick={() => run("check")} className="bg-ink px-4 py-2 font-bold text-white disabled:opacity-50">{busy === "check" ? "확인 중…" : "연결 확인 (테스트 행 1줄 추가)"}</button>
        <button disabled={!!busy} onClick={() => run("sync")} className="border border-ink px-4 py-2 font-bold disabled:opacity-50">{busy === "sync" ? "보내는 중…" : "기존 신청 시트로 보내기"}</button>
      </div>
      <p className="mt-3 text-[13px] text-sub">기존 신청 시트로 보내기: 모든 접수 ID를 확인한 후 누락분만 복구합니다. 시트에 이미 있는 행은 추가하지 않습니다.</p>
      {r && (
        <div role="status" className={`mt-5 border p-4 ${r.ok ? "border-[#2e7d32] bg-[#eef7ee]" : "border-burgundy bg-burgundy-soft"}`}>
          {r.config && <p>Vercel 설정 — 웹 앱 URL: <b>{r.config.url ? "있음" : "없음"}</b> · 비밀키: <b>{r.config.secret ? "있음" : "없음"}</b></p>}
          {out?.kind === "check" && r.ok && <p className="mt-1 font-bold">연결 성공! 시트에 「연결 확인용 행」이 추가됐습니다(지워도 됩니다).</p>}
          {out?.kind === "audit" && r.ok && <div className="mt-3"><p className="font-bold">DB {r.total}건 · 시트 반영 {r.matched}건 · 누락 {r.missing}건</p>{r.checkedAt&&<p className="text-sub">대조 시각: {fmt(r.checkedAt)}</p>}{r.missingRows?.length ? <ul className="mt-3 space-y-2">{r.missingRows.map(row=><li key={row.id}><a className="underline" href={"/admin?id="+row.id}>{fmt(row.created_at)} 접수 · {row.id.slice(0,8)}</a></li>)}</ul>:null}</div>}
          {out?.kind === "sync" && r.total !== undefined && <p className="mt-1">신청 {r.total}건 중 새로 추가 <b>{r.added}</b> · 이미 있음 {r.duplicate} · 실패 {r.failed}{r.remaining ? ` · 미확인 ${r.remaining}건` : ""}</p>}
          {out?.kind === "sync" && !busy && r.ok && !r.remaining && <p className="mt-2 font-bold">전체 대조 완료 · 누락 발견 {r.added??0}건, 복구 완료. 현재 미반영 0건 (대조 시점).</p>}
          {out?.kind === "sync" && busy && <p className="mt-2 text-sub">전체 대조 진행 중…</p>}
          {r.error && <p className="mt-1 font-bold text-burgundy">{r.error}</p>}
        </div>
      )}
      <div className="mt-8 border-t border-line pt-5 text-sub">
        <p className="font-bold text-ink">설정 순서 (README 「구글 시트 연동」)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>시트 → 확장 프로그램 → Apps Script → <code>kr-landing/google-sheet/Code.gs</code> 붙여넣고 저장</li>
          <li>프로젝트 설정 → 스크립트 속성 → <code>SHARED_SECRET</code> 추가</li>
          <li>배포 → 새 배포 → 웹 앱 · 실행: 나 · 액세스: <b>모든 사용자</b> → 웹 앱 URL(…/exec) 복사</li>
          <li>Vercel(한국 프로젝트) → Settings → Environment Variables: <code>GOOGLE_SHEET_WEBHOOK_URL</code>, <code>GOOGLE_SHEET_WEBHOOK_SECRET</code> → <b>Redeploy</b></li>
        </ol>
      </div>
    </section>
  );
}
