"use client";
import { useEffect, useState } from "react";

/** 送信が実際に成功した直後(sessionStorage に記録がある)だけ中身を表示する。直接アクセスはトップへ戻す。 */
export function ThanksGuard({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"checking" | "ok">("checking");
  const [dup, setDup] = useState(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("jp_inquiry_done");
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
      {dup && <p className="mb-6 border-l-2 border-burgundy bg-burgundy-soft px-4 py-3 text-[13px] leading-relaxed">同じ内容のお問い合わせは、すでに受け付けております。重ねてのご送信は不要です。</p>}
      {children}
    </>
  );
}
