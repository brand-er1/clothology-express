"use client";
// 광고 유입 정보(UTM·fbclid)를 30일간 저장하고 상담 신청 때 함께 보낸다.
export type Attribution = { utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string; utm_term?: string; fbclid?: string; landing_url?: string; referrer?: string; at?: number };
const KEY = "brander_kr_attribution";
const DAYS = 30;

export function captureAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(location.search);
  const now: Attribution = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const) {
    const v = p.get(k); if (v) now[k] = v.slice(0, k === "fbclid" ? 500 : 150);
  }
  const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : "";
  const fresh = Boolean(now.utm_source || now.fbclid || ref);
  if (fresh) {
    const a: Attribution = { ...now, referrer: ref.slice(0, 1000) || undefined, landing_url: location.href.split("#")[0].slice(0, 1000), at: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {}
    return a;
  }
  return readAttribution();
}

export function readAttribution(): Attribution {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || "null") as Attribution | null;
    if (a && a.at && Date.now() - a.at < DAYS * 864e5) return a;
  } catch {}
  return { landing_url: typeof location !== "undefined" ? location.href.split("#")[0] : undefined };
}

export function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  return document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.split("=").slice(1).join("=");
}
