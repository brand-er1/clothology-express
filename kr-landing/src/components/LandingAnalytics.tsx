"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getConsent } from "@/lib/tracking";

const visitorKey = "brander_kr_analytics_visitor_v1";
const sessionKey = "brander_kr_analytics_session_v1";
const inactivity = 30 * 60 * 1000;
const kstDay = () => new Date(Date.now() + 9*3600000).toISOString().slice(0,10);
const uuid = () => crypto.randomUUID();
function source() {
  const p = new URLSearchParams(location.search);
  const utm = (p.get("utm_source") || "").toLowerCase();
  let host = "";
  try { host = new URL(document.referrer).hostname.toLowerCase(); } catch {}
  if (p.has("fbclid") || /facebook|instagram|meta|^fb$|^ig$/.test(utm) || /(^|\.)(facebook|instagram)\.com$/.test(host)) return "meta";
  if (p.has("gclid") || utm.includes("google") || /(^|\.)google\./.test(host)) return "google";
  if (utm.includes("naver") || /(^|\.)naver\.com$/.test(host)) return "naver";
  return utm || (host && host !== location.hostname) ? "other" : "direct";
}
function device() {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent)) return "tablet";
  return /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop";
}

/** 한국 랜딩 첫 화면에서 동의한 브라우저만. 원문 URL·IP·고객정보는 전송하지 않는다. */
export function LandingAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname !== "/" || new URLSearchParams(location.search).get("test") === "1" || navigator.webdriver) return;
    let visit = "", visitor = "", session = "", day = "";
    let seconds = 0, since: number | null = null, timer: number | undefined;
    let lastActive = 0;
    const entrySource = source(), entryDevice = device();
    function roll(now: number) {
      if (!visit || day !== kstDay() || now-lastActive > inactivity) {
        visitor = localStorage.getItem(visitorKey) || uuid();
        localStorage.setItem(visitorKey, visitor);
        let prev: { id?: string; at?: number } = {};
        try { prev = JSON.parse(localStorage.getItem(sessionKey) || "{}"); } catch {}
        session = prev.id && prev.at && now-prev.at < inactivity ? prev.id : uuid();
        visit = uuid(); day = kstDay(); seconds = 0;
      }
      lastActive = now;
      localStorage.setItem(sessionKey, JSON.stringify({ id: session, at: now }));
    }
    function send(final = false) {
      if (!visit || getConsent() !== "granted") return;
      if (since !== null) {
        const now = performance.now();
        seconds += Math.min(25, Math.max(0, (now-since)/1000));
        since = now;
      }
      const body = JSON.stringify({ visit, visitor, session, seconds: Math.min(14400,Math.floor(seconds)), source:entrySource, device:entryDevice, consent:true });
      if (final && navigator.sendBeacon?.("/api/analytics", new Blob([body],{type:"application/json"}))) return;
      void fetch("/api/analytics",{method:"POST",headers:{"content-type":"application/json"},body,keepalive:true}).catch(()=>{});
    }
    function tick() {
      if (getConsent() !== "granted" || document.visibilityState !== "visible") return;
      try {
        const now = Date.now();
        if (!visit || day !== kstDay() || now-lastActive > inactivity) {
          if (visit) send();
          roll(now); since = performance.now(); send();
        } else {
          roll(now); if (since === null) since = performance.now(); send();
        }
      } catch { /* storage denied: do not track */ }
    }
    function start() {
      if (timer !== undefined || getConsent() !== "granted") return;
      tick(); timer = window.setInterval(tick,15000);
    }
    function hide() { if (since !== null) { send(true); since = null; } }
    function visibility() { document.visibilityState === "visible" ? tick() : hide(); }
    function consentChanged() {
      if (getConsent() === "granted") start();
      else {
        if (timer !== undefined) window.clearInterval(timer);
        timer = undefined; since = null; visit = ""; visitor = ""; session = "";
        try { localStorage.removeItem(visitorKey); localStorage.removeItem(sessionKey); } catch {}
      }
    }
    function storageChanged(e: StorageEvent) { if (e.key === "brander_kr_consent_v1") consentChanged(); }
    start();
    document.addEventListener("visibilitychange",visibility);
    window.addEventListener("pagehide",hide);
    window.addEventListener("pageshow",visibility);
    window.addEventListener("kr-consent",consentChanged);
    window.addEventListener("storage",storageChanged);
    return () => {
      hide(); if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange",visibility);
      window.removeEventListener("pagehide",hide);
      window.removeEventListener("pageshow",visibility);
      window.removeEventListener("kr-consent",consentChanged);
      window.removeEventListener("storage",storageChanged);
    };
  },[pathname]);
  return null;
}
