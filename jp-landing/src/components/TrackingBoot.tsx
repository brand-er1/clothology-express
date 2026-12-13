"use client";
import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";
import { initTracking, track } from "@/lib/tracking";

/** 流入情報の保存、同意済みなら計測開始、サービス紹介が表示されたら ViewContent を 1 回送る */
export function TrackingBoot() {
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return; // 管理画面では計測しない
    captureAttribution();
    initTracking();
    const target = document.getElementById("services");
    if (!target) return;
    let sent = false;
    const io = new IntersectionObserver((en) => {
      if (!sent && en.some((e) => e.isIntersecting)) { sent = true; track("ViewContent", { content_name: "制作サービス", content_category: "services" }); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(target);
    return () => io.disconnect();
  }, []);
  return null;
}
