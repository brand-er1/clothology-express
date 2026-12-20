"use client";

import { useEffect } from "react";

const headings = ["about", "apparel", "budget", "process", "portfolio", "teamwear", "ai"]
  .map(id => `#${id} h2`).join(", ");
const items = "#apparel > .wrap > ul.mt-5 > li, #portfolio figure";

export function MobileReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

    const mobile = window.matchMedia("(max-width: 767px) and (prefers-reduced-motion: no-preference)");
    const active = new Set<Animation>();
    const seen = new Set<Element>();
    const nodes = document.querySelectorAll(`${headings}, ${items}, #process ol > li`);

    // Start at the viewport edge. Content remains readable without JavaScript.
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting || !mobile.matches || seen.has(target)) continue;
        seen.add(target);
        observer.unobserve(target);
        if (boundingClientRect.top < 0 || target.matches(":focus-within")) continue;

        const photo = target.matches("figure");
        const heading = target.matches("h2");
        const stagger = target.matches(items) && target.matches(":nth-child(even)");
        const animation = target.animate(
          [
            { opacity: 0, transform: photo ? "translateY(14px) scale(.975)" :
              heading ? "translateY(10px)" : "translateY(6px)" },
            { opacity: 1, transform: "none" }
          ],
          {
            duration: photo ? 380 : heading ? 320 : 260,
            delay: stagger ? 55 : 0,
            fill: "backwards",
            easing: "cubic-bezier(.22,.75,.3,1)"
          }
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
      if (!mobile.matches) return;
      nodes.forEach(node => {
        if (!seen.has(node)) observer.observe(node);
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
