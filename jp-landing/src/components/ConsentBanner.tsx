"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getConsent, setConsent } from "@/lib/tracking";

export function ConsentBanner() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return; // 管理画面では表示・計測しない
    setOpen(getConsent() === null);
    const reopen = () => setOpen(true);
    window.addEventListener("jp-consent-open", reopen);
    return () => window.removeEventListener("jp-consent-open", reopen);
  }, []);
  if (!open) return null;
  const choose = (v: "granted" | "denied") => { setConsent(v); setOpen(false); };
  return (
    <div role="dialog" aria-label="Cookieの利用について" className="fixed inset-x-0 bottom-0 z-50 border-t border-ink bg-white pb-[env(safe-area-inset-bottom)]" data-consent-banner>
      <div className="wrap flex flex-col gap-3 py-4 md:flex-row md:items-center md:gap-8">
        <p className="text-[13px] leading-[1.8] text-sub">
          当サイトでは、広告の効果測定とサイト改善のため、Meta Pixel・Google Analytics による Cookie 等を利用しています。計測を希望されない場合は「必要なもののみ」を選択してください。詳しくは<Link href="/privacy#cookie" className="underline underline-offset-4">プライバシーポリシー</Link>をご覧ください。
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => choose("denied")} className="btn-outline min-h-[44px] flex-1 px-4 text-[13px]">必要なもののみ</button>
          <button type="button" onClick={() => choose("granted")} className="btn-primary min-h-[44px] flex-1 px-5 text-[13px]">同意する</button>
        </div>
      </div>
    </div>
  );
}

export function ConsentSettingsLink() {
  return <button type="button" className="underline underline-offset-4" onClick={() => window.dispatchEvent(new Event("jp-consent-open"))}>Cookie設定</button>;
}
