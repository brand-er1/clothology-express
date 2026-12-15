"use client";
// 계측: Meta 픽셀은 <head>의 기본 코드로 불러온다(「필수만 허용」 선택자·관리자 화면 제외). GA4도 거부하지 않았으면 불러온다. 모든 이벤트는 window.__krEvents 에도 기록(검증용).
import { siteConfig } from "./config";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq; dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; __krEvents?: { name: string; data: Record<string, unknown>; eventId?: string; sent: boolean }[] }
}

export type Consent = "granted" | "denied" | null;
const CONSENT_KEY = "brander_kr_consent_v1";
const LEADS_KEY = "brander_kr_leads";
let loaded = false;

export function getConsent(): Consent {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === "granted" || v === "denied" ? v : null; } catch { return null; }
}
/** 「필수만 허용」(denied)을 고르지 않았다면 측정한다 */
export const trackingAllowed = () => getConsent() !== "denied";
export function setConsent(v: "granted" | "denied") {
  try { localStorage.setItem(CONSENT_KEY, v); } catch {}
  if (v === "granted") initTracking();
  else {
    try { window.fbq?.("consent", "revoke"); } catch {}
    try { window.gtag?.("consent", "update", { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }); } catch {}
  }
  window.dispatchEvent(new CustomEvent("kr-consent", { detail: v }));
}

export function initTracking() {
  if (loaded || typeof window === "undefined" || !trackingAllowed()) return;
  loaded = true;
  const { metaPixelId, ga4Id } = siteConfig;
  if (window.fbq) {
    // <head>의 Meta 픽셀 기본 코드로 init·PageView 완료. 이전에 철회했다면 다시 허용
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
  (window.__krEvents ??= []).push({ name, data, eventId, sent });
  if (new URLSearchParams(location.search).has("debug")) console.info("[BRAND-ER KR event]", name, data, eventId ?? "", sent ? "" : "(미동의로 전송 안 함)");
}

// Meta 표준 이벤트: PageView / ViewContent / Contact / Lead. 나머지는 맞춤 이벤트.
const META_STANDARD = new Set(["ViewContent", "Contact", "Lead", "CompleteRegistration"]);
const GA_NAME: Record<string, string> = {
  ViewContent: "view_content", Contact: "contact", Lead: "generate_lead",
  CompleteRegistration: "sign_up", KakaoClick: "kakao_click", PhoneClick: "phone_click", FormStart: "form_start_inquiry", SelectItem: "select_item", CtaClick: "cta_click", SelectProductionType: "select_production_type"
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

/** Lead는 DB 저장 성공 후 한 번만. 같은 전송 키로는 다시 보내지 않는다. */
export function trackLeadOnce(eventId: string, data: Record<string, unknown>) {
  let fired: string[] = [];
  try { fired = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]"); } catch {}
  if (fired.includes(eventId)) return false;
  track("Lead", { currency: "KRW", value: 0, ...data }, eventId);
  // 문의 양식 제출 완료(DB 저장 성공) 시 Meta 표준 이벤트 CompleteRegistration
  track("CompleteRegistration", { content_name: data.content_name, status: true }, `${eventId}-cr`);
  try { localStorage.setItem(LEADS_KEY, JSON.stringify([...fired, eventId].slice(-20))); } catch {}
  return true;
}
