"use client";

import { useEffect } from "react";

export function MobileReveal() {
  useEffect(() => {
    const section = document.getElementById("portfolio");
    if (!section || !("IntersectionObserver" in window) || !Element.prototype.animate) return;

    const mobile = window.matchMedia("(max-width: 767px) and (prefers-reduced-motion: no-preference)");
    const cards = section.querySelectorAll<HTMLElement>("figure");
    const originalOverflow = section.style.overflowX;
    const active = new Set<Animation>();
    const seen = new Set<Element>();

    // Keep the observed boxes in place until they clear the fixed bottom bar.
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !mobile.matches || seen.has(target)) continue;
        seen.add(target);
        observer.unobserve(target);
        (target as HTMLElement).style.removeProperty("opacity");

        const from = target.matches(":nth-child(odd)") ? "-50vw" : "50vw";
        const animation = target.animate(
          [{ transform: `translateX(${from})` }, { transform: "translateX(0)" }],
          { duration: 220, easing: "cubic-bezier(.18,.65,.3,1)" }
        );
        active.add(animation);
        animation.onfinish = animation.oncancel = () => { active.delete(animation); };
      }
    }, { rootMargin: "0px 0px -96px 0px" });

    function stop() {
      observer.disconnect();
      active.forEach(animation => animation.cancel());
      active.clear();
      cards.forEach(card => card.style.removeProperty("opacity"));
      if (section) section.style.overflowX = originalOverflow;
    }

    function sync() {
      stop();
      if (!mobile.matches || !section) return;
      section.style.overflowX = CSS.supports("overflow-x", "clip") ? "clip" : "hidden";
      cards.forEach(card => {
        if (seen.has(card)) return;
        card.style.opacity = "0";
        observer.observe(card);
      });
    }

    mobile.addEventListener("change", sync);
    sync();
    return () => {
      mobile.removeEventListener("change", sync);
      stop();
    };
  }, []);

  return null;
}
