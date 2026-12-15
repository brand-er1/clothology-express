"use client";
// 計測: Meta Pixel は <head> の基本コードで読み込み(「必要なもののみ」選択者・管理画面を除く)。GA4 も同様に拒否されていなければ読み込む。全イベントは window.__jpEvents にも記録(検証用)。
import { siteConfig } from "./config";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq; dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; __jpEvents?: { name: string; data: Record<string, unknown>; eventId?: string; sent: boolean }[] }
}

export type Consent = "granted" | "denied" | null;
const CONSENT_KEY = "brander_jp_consent_v1";
const LEADS_KEY = "brander_jp_leads";
let loaded = false;

export function getConsent(): Consent {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === "granted" || v === "denied" ? v : null; } catch { return null; }
}
/** 「必要なもののみ」(denied) を選んでいなければ計測する */
export const trackingAllowed = () => getConsent() !== "denied";
export function setConsent(v: "granted" | "denied") {
  try { localStorage.setItem(CONSENT_KEY, v); } catch {}
  if (v === "granted") initTracking();
  else {
    try { window.fbq?.("consent", "revoke"); } catch {}
    try { window.gtag?.("consent", "update", { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }); } catch {}
  }
  window.dispatchEvent(new CustomEvent("jp-consent", { detail: v }));
}

export function initTracking() {
  if (loaded || typeof window === "undefined" || !trackingAllowed()) return;
  loaded = true;
  const { metaPixelId, ga4Id } = siteConfig;
  if (window.fbq) {
    // <head> の Meta Pixel 基本コードで init・PageView 済み。以前に撤回していた場合は再開する
    try { window.fbq("consent", "grant"); } catch {}
  } else if (metaPixelId) {
    /* eslint-disable */
    (function (f: any, b: Document, e: string, v: string) {
      if (f.fbq) return; const n: any = (f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); });
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      const t = b.createElement(e) as HTMLScriptElement; t.async = true; t.src = v; const s = b.getElementsByTagName(e)[0]; s.parentNode!.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    /* eslint-enable */
    window.fbq!("init", metaPixelId);
    window.fbq!("track", "PageView");
  }
  if (ga4Id) {
    const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer!.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ga4Id);
  }
  record("PageView", {}, undefined, true);
}

function record(name: string, data: Record<string, unknown>, eventId: string | undefined, sent: boolean) {
  (window.__jpEvents ??= []).push({ name, data, eventId, sent });
  if (new URLSearchParams(location.search).has("debug")) console.info("[BRAND-ER JP event]", name, data, eventId ?? "", sent ? "" : "(計測停止中のため未送信)");
}

// Meta 標準イベント: PageView / ViewContent / Contact / Lead。それ以外はカスタムイベント。
const META_STANDARD = new Set(["ViewContent", "Contact", "Lead", "CompleteRegistration"]);
const GA_NAME: Record<string, string> = {
  ViewContent: "view_content", Contact: "contact", Lead: "generate_lead",
  CompleteRegistration: "sign_up", LineClick: "line_click", FormStart: "form_start_inquiry", SelectItem: "select_item", CtaClick: "cta_click", SelectProductionType: "select_production_type"
};

export function track(name: string, data: Record<string, unknown> = {}, eventId?: string) {
  if (typeof window === "undefined") return;
  const ok = trackingAllowed();
  record(name, data, eventId, ok);
  if (!ok) return;
  try {
    if (window.fbq) {
      if (META_STANDARD.has(name)) window.fbq("track", name, data, eventId ? { eventID: eventId } : undefined);
      else window.fbq("trackCustom", name, data);
    }
  } catch {}
  try { if (window.gtag) window.gtag("event", GA_NAME[name] ?? name, eventId ? { ...data, event_id: eventId } : data); } catch {}
}

/** Lead は DB 保存成功後に 1 回だけ。同じ送信キーでは二度と送らない。 */
export function trackLeadOnce(eventId: string, data: Record<string, unknown>) {
  let fired: string[] = [];
  try { fired = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]"); } catch {}
  if (fired.includes(eventId)) return false;
  track("Lead", { currency: "JPY", value: 0, ...data }, eventId);
  // 문의 양식 제출 완료(DB 저장 성공) 시 Meta 표준 이벤트 CompleteRegistration
  track("CompleteRegistration", { content_name: data.content_name, status: true }, `${eventId}-cr`);
  try { localStorage.setItem(LEADS_KEY, JSON.stringify([...fired, eventId].slice(-20))); } catch {}
  return true;
}
