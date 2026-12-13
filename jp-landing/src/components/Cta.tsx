"use client";
import { siteConfig } from "@/lib/config";
import { track } from "@/lib/tracking";

export type Preset = { item?: string; productionType?: string };
export function presetForm(p: Preset) {
  window.dispatchEvent(new CustomEvent<Preset>("jp-preset", { detail: p }));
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

export function LineIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 3C6.48 3 2 6.6 2 11.05c0 3.99 3.55 7.33 8.35 7.96.33.07.77.22.88.5.1.26.07.66.03.92l-.14.85c-.04.26-.2 1 .88.55 1.08-.46 5.83-3.43 7.95-5.88C21.4 14.34 22 12.77 22 11.05 22 6.6 17.52 3 12 3Zm-3.6 10.64H6.4a.53.53 0 0 1-.53-.53V9.13a.53.53 0 1 1 1.06 0v3.45H8.4a.53.53 0 1 1 0 1.06Zm2.06-.53a.53.53 0 1 1-1.06 0V9.13a.53.53 0 1 1 1.06 0v3.98Zm4.8 0a.53.53 0 0 1-.95.32l-2.04-2.78v2.46a.53.53 0 1 1-1.06 0V9.13a.53.53 0 0 1 .95-.32l2.04 2.78V9.13a.53.53 0 1 1 1.06 0v3.98Zm3.22-2.52a.53.53 0 1 1 0 1.06h-1.47v.93h1.47a.53.53 0 1 1 0 1.06h-2a.53.53 0 0 1-.53-.53V9.13c0-.29.24-.53.53-.53h2a.53.53 0 1 1 0 1.06h-1.47v.93h1.47Z" />
    </svg>
  );
}

/** LINE 公式アカウントへのリンク。URL 未設定なら何も表示しない。 */
export function LineButton({ location, className = "btn-line", children }: { location: string; className?: string; children: React.ReactNode }) {
  if (!siteConfig.lineUrl) return null;
  return (
    <a href={siteConfig.lineUrl} target="_blank" rel="noopener noreferrer" className={className} data-line={location}
      onClick={() => { track("Contact", { method: "LINE", location }); track("LineClick", { location }); }}>
      <LineIcon />{children}
    </a>
  );
}
