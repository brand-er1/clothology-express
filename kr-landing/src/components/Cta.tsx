"use client";
import { siteConfig } from "@/lib/config";
import { track } from "@/lib/tracking";
import type { CartLine } from "@/lib/form-questions";

/** 신청서 미리 채우기: 품목, 상담 유형, 단체복 견적 바구니, 문의 내용(비어 있을 때만) */
export type Preset = { item?: string; productionType?: string; cart?: CartLine[]; message?: string };
export function presetForm(p: Preset) {
  window.dispatchEvent(new CustomEvent<Preset>("kr-preset", { detail: p }));
}
export function goToForm() {
  const el = document.getElementById("contact");
  el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", "#contact");
}

export function CtaLink({ location, preset, className, children }: { location: string; preset?: Preset; className?: string; children: React.ReactNode }) {
  return (
    <a href="#contact" className={className} data-cta={location}
      onClick={(e) => { e.preventDefault(); track("CtaClick", { location }); if (preset) presetForm(preset); goToForm(); }}>
      {children}
    </a>
  );
}

export function KakaoIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 3.2c-5.3 0-9.6 3.4-9.6 7.6 0 2.7 1.8 5.1 4.5 6.4l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.5.1.9.1 1.4.1 5.3 0 9.6-3.4 9.6-7.7S17.3 3.2 12 3.2Z" />
    </svg>
  );
}

/** 카카오톡 상담 링크. URL이 비어 있으면 표시하지 않는다. */
export function KakaoButton({ location, className = "btn-kakao", children }: { location: string; className?: string; children: React.ReactNode }) {
  if (!siteConfig.kakaoUrl) return null;
  return (
    <a href={siteConfig.kakaoUrl} target="_blank" rel="noopener noreferrer" className={className} data-kakao={location}
      onClick={() => { track("Contact", { method: "kakao", location }); track("KakaoClick", { location }); }}>
      <KakaoIcon />{children}
    </a>
  );
}

/** 전화 상담 링크. 번호가 비어 있으면 표시하지 않는다. */
export function TelLink({ location, className, children }: { location: string; className?: string; children?: React.ReactNode }) {
  if (!siteConfig.tel) return null;
  return (
    <a href={`tel:${siteConfig.tel.replace(/[^\d+]/g, "")}`} className={className} data-tel={location}
      onClick={() => { track("Contact", { method: "phone", location }); track("PhoneClick", { location }); }}>
      {children ?? siteConfig.tel}
    </a>
  );
}
