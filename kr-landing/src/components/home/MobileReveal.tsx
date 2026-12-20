"use client";

import { useEffect } from "react";

const targets = [
  "main > section[id] h2",
  "#about ul > li",
  "#apparel > .wrap > ul > li",
  "#budget .wrap > ul > li",
  "#process ol > li",
  "#portfolio figure",
  "#guide details",
].join(", ");

export function MobileReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

    const mobile = window.matchMedia("(max-width: 767px) and (prefers-reduced-motion: no-preference)");
    const active = new Set<Animation>();
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !mobile.matches) continue;
        observer.unobserve(target);
        if (target.matches(":focus-within")) continue;

        const from = target.matches("h2, :nth-child(odd)") ? -18 : 18;
        const animation = target.animate(
          [
            { transform: `translateX(${from}px)`, opacity: 0.15 },
            { transform: "translateX(0)", opacity: 1 },
          ],
          { duration: 480, easing: "cubic-bezier(.2,.75,.25,1)" }
        );
        active.add(animation);
        animation.onfinish = animation.oncancel = () => { active.delete(animation); };
      }
    });

    function stop() {
      observer.disconnect();
      active.forEach(animation => animation.cancel());
      active.clear();
    }

    function sync() {
      stop();
      if (mobile.matches) {
        document.querySelectorAll(targets).forEach(node => observer.observe(node));
      }
    }

    sync();
    mobile.addEventListener("change", sync);
    return () => {
      mobile.removeEventListener("change", sync);
      stop();
    };
  }, []);

  return null;
}
