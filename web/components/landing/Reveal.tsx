"use client";

import { useEffect } from "react";

// data-reveal wali cheezein scroll par narmi se aati hain, sirf aik dafa. Pehli screen par jo pehle se dikh raha ho usay nahi chherta.
// JS na chale ya "reduced motion" ho to sab kuch waise hi dikhta hai.
export function Reveal() {
  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const below = [...document.querySelectorAll<HTMLElement>("[data-reveal]")].filter((el) => el.getBoundingClientRect().top > innerHeight);
    const seen = new IntersectionObserver((list) => {
      for (const { isIntersecting, target } of list) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.reveal = "in";
        seen.unobserve(target);
      }
    }, { rootMargin: "0px 0px -10% 0px" });
    for (const el of below) {
      el.dataset.reveal = "wait";
      seen.observe(el);
    }
    return () => {
      seen.disconnect();
      for (const el of below) el.dataset.reveal = "";
    };
  }, []);
  return null;
}
