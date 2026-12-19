"use client";
import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";
import { initTracking, track } from "@/lib/tracking";

/** 유입 정보 저장, 동의했으면 계측 시작, 서비스 소개가 보이면 ViewContent를 한 번 보낸다 */
export function TrackingBoot() {
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return; // 관리자 화면에서는 계측하지 않음
    captureAttribution();
    initTracking();
    const target = document.getElementById("apparel");
    if (!target) return;
    let sent = false;
    const io = new IntersectionObserver((en) => {
      if (!sent && en.some((e) => e.isIntersecting)) { sent = true; track("ViewContent", { content_name: "브랜드 의류 생산·납품", content_category: "apparel" }); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(target);
    return () => io.disconnect();
  }, []);
  return null;
}
