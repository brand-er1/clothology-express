"use client";
import { useCallback, useEffect, useState } from "react";

type Daily = { date:string; visitors:number; sessions:number; views:number; avgSeconds:number|null; inquiries:number };
type Stats = { updatedAt:string; firstTrackedAt:string|null; dau:number; wau:number; mau:number; sessions:number; views:number; avgSeconds:number|null; allInquiries:number; newInquiries:number; todayInquiries:number; periodInquiries:number; daily:Daily[]; devices:Record<string,number>; sources:Record<string,number> };
const n = (v:number) => v.toLocaleString("ko-KR");
const duration = (s:number|null) => s === null ? "—" : Math.floor(s/60)+"분 "+s%60+"초";
const kst = (v:string) => new Date(v).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"});
const names: Record<string,string> = { mobile:"모바일",desktop:"데스크톱",tablet:"태블릿",meta:"Meta / Instagram",google:"Google",naver:"네이버",direct:"직접 방문",other:"기타" };

function Metric({title,value,detail}:{title:string;value:string;detail:string}) {
  return <div className="rounded-xl border border-line bg-white p-5"><p className="text-[13px] font-bold text-sub">{title}</p><p className="mt-3 text-[28px] font-bold tracking-tight text-ink">{value}</p><p className="mt-2 text-[12px] leading-relaxed text-sub">{detail}</p></div>;
}

export function AnalyticsPanel({getToken,onInquiries,onSheet}:{getToken:()=>Promise<string>;onInquiries:()=>void;onSheet:()=>void}) {
  const [data,setData] = useState<Stats|null>(null);
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState("");
  const [audit,setAudit] = useState<{missing:number;matched:number;total:number;checkedAt:string}|null>(null);
  const [auditBusy,setAuditBusy] = useState(false);
  const [auditError,setAuditError] = useState("");
  const [days,setDays] = useState<7|30>(30);
  const refresh = useCallback(async ()=>{
    setBusy(true);setError("");setAuditBusy(true);setAuditError("");setAudit(null);
    try {
      const token = await getToken();
      void fetch("/api/admin/sheet",{method:"POST",headers:{"content-type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({action:"audit"}),cache:"no-store"})
        .then(async res=>{const r=await res.json();if(!res.ok||!r.ok||typeof r.missing!=="number") throw Error(r.error||"시트 대조 실패");setAudit(r);})
        .catch(e=>setAuditError(e instanceof Error?e.message:"시트 대조 실패")).finally(()=>setAuditBusy(false));
      const res = await fetch("/api/admin/analytics",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
      const out = await res.json();
      if (!res.ok) throw Error(out.error || "분석 데이터를 불러오지 못했습니다.");
      setData(out as Stats);
    } catch(e) { setData(null);setError(e instanceof Error?e.message:"연결 오류");setAuditBusy(false); }
    finally {setBusy(false);}
  },[getToken]);
  useEffect(()=>{void refresh();},[refresh]);
  const daily = data?.daily.slice(-days) ?? [];
  const first = data?.firstTrackedAt? new Date(new Date(data.firstTrackedAt).getTime()+9*3600000).toISOString().slice(0,10):null;
  const max = Math.max(1,...daily.map(x=>Math.max(x.visitors,x.inquiries)));
  return <section className="mx-auto max-w-[1480px] px-4 py-6 md:px-8 md:py-9">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-[12px] font-bold tracking-widest text-burgundy">BRAND-ER · KR</p><h1 className="mt-1 text-[25px] font-bold md:text-[30px]">랜딩 운영 대시보드</h1><p className="mt-2 text-[14px] text-sub">방문 분석과 제작 문의 현황 · 한국 표준시(KST)</p></div>
      <button className="rounded-lg border border-line bg-white px-4 py-2.5 font-bold" onClick={refresh} disabled={busy||auditBusy}>{busy?"불러오는 중…":"새로고침"}</button>
    </div>
    {error && <div role="alert" className="mt-5 rounded-lg border border-burgundy bg-burgundy-soft p-4 text-burgundy">{error} · 연결 상태를 확인하세요.</div>}
    {busy && !data && <p className="mt-8 text-sub">실제 데이터를 불러오고 있습니다…</p>}
    {data && <>
      {!first && <p className="mt-5 rounded-xl border border-line bg-ivory p-4 text-[14px]">새 방문 분석은 배포 후 동의한 방문부터 수집됩니다. 아직 기록된 방문이 없으므로 방문 지표는 미집계로 표시합니다.</p>}
      {first && <p className="mt-4 text-sub">방문 수집 시작: {kst(data.firstTrackedAt!)} · 최종 조회: {kst(data.updatedAt)}</p>}
      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric title="DAU · 오늘 순방문" value={first?n(data.dau):"미집계"} detail="오늘 방문한 동의 브라우저 수"/>
        <Metric title="WAU · 7일 순방문" value={first?n(data.wau):"미집계"} detail="최근 7일 중복 제외"/>
        <Metric title="MAU · 30일 순방문" value={first?n(data.mau):"미집계"} detail="최근 30일 중복 제외"/>
        <Metric title="평균 체류시간" value={duration(data.avgSeconds)} detail="최근 30일 세션당 화면 노출 시간"/>
        <Metric title="방문 세션" value={first?n(data.sessions):"미집계"} detail="최근 30일 · 30분 비활동 시 새 세션"/>
        <Metric title="페이지 조회" value={first?n(data.views):"미집계"} detail="최근 30일 한국 랜딩 새 방문 기록"/>
        <Metric title="오늘 문의" value={n(data.todayInquiries)+"건"} detail={"최근 30일 "+n(data.periodInquiries)+"건 · 테스트 제외"}/>
        <Metric title="미응대 문의" value={n(data.newInquiries)+"건"} detail={"전체 "+n(data.allInquiries)+"건 중 신규 상태"}/>
      </div>
      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        <button onClick={onInquiries} className="rounded-xl border border-line bg-white p-5 text-left hover:border-burgundy"><p className="text-[15px] font-bold">문의 목록 관리</p><p className="mt-2 text-sub">접수 내용·진행 상태·담당자 메모 확인</p></button>
        <button onClick={onSheet} className="rounded-xl border border-line bg-white p-5 text-left hover:border-burgundy"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[15px] font-bold">구글 시트 누락 대조</p><b className={"text-[20px] "+(audit&&audit.missing?"text-burgundy":"text-ink")}>{auditBusy?"확인 중…":audit? n(audit.missing)+"건 누락":"확인 불가"}</b></div><p className="mt-2 text-sub">{audit?("접수 "+n(audit.total)+"건 · 시트 반영 "+n(audit.matched)+"건 · "+kst(audit.checkedAt)):(auditError||"DB 접수 ID 비교 및 누락 복구 · 테스트 제외")}</p></button>
      </div>
      <div className="mt-5 rounded-xl border border-line bg-white p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[17px] font-bold">일별 방문 및 문의 추이</h2><div className="flex rounded-lg border border-line p-1">{([7,30] as const).map(v=><button key={v} onClick={()=>setDays(v)} aria-pressed={days===v} className={"rounded-md px-3 py-1.5 font-bold "+(days===v?"bg-burgundy text-white":"text-sub")}>{v}일</button>)}</div></div>
        <div className="mt-3 flex flex-wrap gap-4 text-[12px] text-sub"><span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-burgundy"/>순방문</span><span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-[#a8a8ad]"/>문의</span></div>
        <div className="mt-5 overflow-x-auto"><div className="min-w-[460px]">
          <div className="flex h-[180px] items-end gap-1 border-b border-line" aria-label="일별 순방문 및 문의 막대 차트">
            {daily.map(d=><div key={d.date} className="flex h-full min-w-0 flex-1 items-end justify-center gap-[2px]" title={d.date+" · 순방문 "+(!first||d.date<first?"미집계":d.visitors)+" · 문의 "+d.inquiries}><div className="w-[38%] rounded-t-sm bg-burgundy" style={{height:(d.visitors/max*100)+"%"}}/><div className="w-[38%] rounded-t-sm bg-[#a8a8ad]" style={{height:(d.inquiries/max*100)+"%"}}/></div>)}
          </div>
          <div className="flex gap-1 text-[10px] text-sub">{daily.map((d,i)=><div key={d.date} className="min-w-0 flex-1 text-center">{(i===0||i===daily.length-1||i%(days===7?1:5)===0)?d.date.slice(5):""}</div>)}</div>
        </div></div>
        <p className="mt-4 text-[12px] text-sub">문의는 동의 여부와 무관하게 실제 DB 전체 접수를 집계합니다. 방문 수집 시작 전 데이터는 복원되지 않습니다.</p>
        <div className="mt-5 max-h-[330px] overflow-auto rounded-lg border border-line"><table className="w-full min-w-[540px] text-left"><thead className="sticky top-0 bg-ivory"><tr>{["날짜","순방문","세션","평균 체류","문의"].map(v=><th className="px-3 py-2" key={v}>{v}</th>)}</tr></thead><tbody>{[...daily].reverse().map(d=><tr className="border-t border-line" key={d.date}><td className="p-3">{d.date}</td><td className="p-3">{!first||d.date<first?"—":n(d.visitors)}</td><td className="p-3">{!first||d.date<first?"—":n(d.sessions)}</td><td className="p-3">{duration(d.avgSeconds)}</td><td className="p-3">{n(d.inquiries)}</td></tr>)}</tbody></table></div>
      </div>
      <div className="mt-5 grid gap-3 lg:grid-cols-2">{([["기기별 순방문",data.devices],["유입 경로별 순방문",data.sources]] as const).map(([title,items])=><div className="rounded-xl border border-line bg-white p-5" key={title}><h2 className="text-[17px] font-bold">{title}</h2><p className="mt-1 text-[12px] text-sub">최근 30일 · 분류별 중복 방문 가능</p>{!Object.keys(items).length?<p className="mt-5 text-sub">아직 수집된 방문이 없습니다.</p>:Object.entries(items).sort((a,b)=>b[1]-a[1]).map(([key,v])=><div key={key} className="mt-4"><div className="flex justify-between"><span>{names[key]||key}</span><b>{n(v)}</b></div><div className="mt-1 h-2 rounded-full bg-ivory"><div className="h-full rounded-full bg-burgundy" style={{width:Math.min(100,v/Math.max(1,data.mau)*100)+"%"}}/></div></div>)}</div>)}</div>
      <p className="mt-5 text-[12px] leading-relaxed text-sub">통계는 한국 랜딩 첫 화면에서 측정에 동의한 브라우저만 집계됩니다. 관리자·테스트·알려진 봇 제외. 다른 기기/브라우저를 이용하면 별도 사용자로 집계될 수 있습니다.</p>
    </>}
  </section>;
}
