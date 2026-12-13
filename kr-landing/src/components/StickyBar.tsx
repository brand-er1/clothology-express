"use client";
import { useEffect, useState } from "react";
import { CtaLink, KakaoButton } from "./Cta";
import { kakaoEnabled } from "@/lib/config";

/** 모바일 하단 고정 버튼. 상담 신청서가 보이는 동안에는 숨긴다. */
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
    <div data-sticky className={`fixed inset-x-0 bottom-0 z-40 grid gap-2 border-t border-line bg-white/95 px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] backdrop-blur transition-transform md:hidden ${kakaoEnabled() ? "grid-cols-2" : "grid-cols-1"} ${hidden ? "translate-y-[130%]" : ""}`}>
      <KakaoButton location="sticky" className="btn-kakao min-h-[52px] px-2 text-[15px]">카카오톡 상담</KakaoButton>
      <CtaLink location="sticky" className="btn-primary min-h-[52px] px-2 text-[15px]">무료 견적 받기</CtaLink>
    </div>
  );
}
