"use client";

import { useEffect } from "react";

export function MobileReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const track = document.querySelector('[aria-roledescription="slide"]')?.parentElement;
    const hero = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-br-current", entry.intersectionRatio >= .6);
      }
    }, { root: track || null, threshold: .6 });
    track?.querySelectorAll('[aria-roledescription="slide"]').forEach(slide => hero.observe(slide));

    const selectors = [
      "main > section[aria-label] > ul.wrap > li > b",
      "#about li > span > span", "#apparel ul.mt-5 > li",
      "#budget .wrap > ul > li", "#process ol > li", "#portfolio figure",
      "#teamwear li.flex-col",
      "#guide > .wrap > div:first-child", "#guide details",
      "#contact > .wrap > div:first-child",
      ":is(#about,#apparel,#budget,#process,#portfolio,#teamwear,#ai) h2"
    ];
    const targets = document.querySelectorAll<HTMLElement>(selectors.join(", "));
    const reveal = new IntersectionObserver(entries => {
      // Only stagger neighbours entering together, never queue a long list.
      const rows = new Map<number, number>();
      for (const {target, isIntersecting, boundingClientRect: rect} of entries) {
        if (!isIntersecting || !(target instanceof HTMLElement)) continue;
        reveal.unobserve(target);
        if (rect.top < 0 || target.matches(":focus-within")) continue;
        const row = Math.round(rect.top);
        const order = rows.get(row) || 0;
        rows.set(row, order + 1);
        target.style.setProperty("--br-wait", Math.min(order, 3) * 55 + "ms");
        target.setAttribute("data-br-enter", "");
      }
    });
    targets.forEach(node => reveal.observe(node));
    // Wait until the form clears the sticky footer, independent of the heading.
    const form = document.querySelector("#contact form");
    const showForm = () => {
      form?.removeAttribute("data-br-waiting");
      form?.removeAttribute("data-br-pop");
      entrance.disconnect();
    };
    const entrance = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      showForm();
      if (!form?.matches(":focus-within")) form?.setAttribute("data-br-pop", "");
    }, { rootMargin: "0px 0px -152px 0px" });
    if (form && !form.matches(":focus-within")) {
      form.setAttribute("data-br-waiting", "");
      form.addEventListener("focusin", showForm, { once: true });
      entrance.observe(form);
    }
    return () => {
      showForm();
      form?.removeEventListener("focusin", showForm);
      hero.disconnect();
      reveal.disconnect();
      track?.querySelectorAll("[data-br-current]").forEach(slide => slide.removeAttribute("data-br-current"));
      targets.forEach(node => {
        node.removeAttribute("data-br-enter");
        node.style.removeProperty("--br-wait");
      });
    };
  }, []);

  return null;
}
