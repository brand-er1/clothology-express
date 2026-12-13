"use client";
import { useEffect, useState } from "react";

/** 전송이 실제로 성공한 직후(sessionStorage 기록이 있을 때)만 내용을 보여 준다. 직접 접속하면 첫 화면으로 보낸다. */
export function ThanksGuard({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"checking" | "ok">("checking");
  const [dup, setDup] = useState(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("kr_inquiry_done");
      const rec = raw ? (JSON.parse(raw) as { id?: string; duplicate?: boolean; at?: number }) : null;
      if (rec?.id && typeof rec.at === "number" && Date.now() - rec.at < 60 * 60 * 1000) {
        setDup(Boolean(rec.duplicate));
        setState("ok");
        return;
      }
    } catch { /* noop */ }
    location.replace("/");
  }, []);
  if (state === "checking") return <div className="min-h-[60vh]" aria-busy="true" />;
  return (
    <>
      {dup && <p className="mb-6 border-l-2 border-burgundy bg-burgundy-soft px-4 py-3 text-[13px] leading-relaxed">같은 내용의 상담 신청이 이미 접수되어 있습니다. 다시 보내지 않으셔도 됩니다.</p>}
      {children}
    </>
  );
}
