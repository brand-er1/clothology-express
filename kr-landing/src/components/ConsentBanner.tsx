"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getConsent, setConsent } from "@/lib/tracking";

export function ConsentBanner() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return; // 관리자 화면에서는 표시·계측하지 않음
    setOpen(getConsent() === null);
    const reopen = () => setOpen(true);
    window.addEventListener("kr-consent-open", reopen);
    return () => window.removeEventListener("kr-consent-open", reopen);
  }, []);
  if (!open) return null;
  const choose = (v: "granted" | "denied") => { setConsent(v); setOpen(false); };
  return (
    <div role="dialog" aria-label="쿠키 사용 안내" className="fixed inset-x-0 bottom-0 z-50 border-t border-ink bg-white pb-[env(safe-area-inset-bottom)]" data-consent-banner>
      <div className="wrap flex flex-col gap-3 py-4 md:flex-row md:items-center md:gap-8">
        <p className="text-[13px] leading-[1.8] text-sub">
          광고 효과 측정과 사이트 개선을 위해 Meta 픽셀·Google 애널리틱스 쿠키 및 브랜더 방문 분석을 사용합니다. 측정을 원하지 않으시면 「필수만 허용」을 눌러 주세요. 자세한 내용은 <Link href="/privacy#cookie" className="underline underline-offset-4">개인정보처리방침</Link>을 확인해 주세요.
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => choose("denied")} className="btn-outline min-h-[44px] flex-1 whitespace-nowrap px-4 text-[13px]">필수만 허용</button>
          <button type="button" onClick={() => choose("granted")} className="btn-primary min-h-[44px] flex-1 whitespace-nowrap px-5 text-[13px]">동의</button>
        </div>
      </div>
    </div>
  );
}

export function ConsentSettingsLink() {
  return <button type="button" className="underline underline-offset-4" onClick={() => window.dispatchEvent(new Event("kr-consent-open"))}>쿠키 설정</button>;
}
