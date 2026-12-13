"use client";
import { useEffect, useState } from "react";
import { CtaLink, LineButton } from "./Cta";
import { lineEnabled } from "@/lib/config";

/** スマホ下部の固定ボタン。問い合わせフォームが見えている間は隠す。 */
export function StickyBar() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = document.getElementById("contact");
    if (!el) return;
    const io = new IntersectionObserver((en) => setHidden(en.some((e) => e.isIntersecting)), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div data-sticky className={`fixed inset-x-0 bottom-0 z-40 grid gap-2 border-t border-line bg-white/95 px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] backdrop-blur transition-transform md:hidden ${lineEnabled() ? "grid-cols-2" : "grid-cols-1"} ${hidden ? "translate-y-[130%]" : ""}`}>
      <LineButton location="sticky" className="btn-line min-h-[52px] px-2 text-[15px]">LINEで相談</LineButton>
      <CtaLink location="sticky" className="btn-primary min-h-[52px] px-2 text-[15px]">無料見積もり</CtaLink>
    </div>
  );
}
