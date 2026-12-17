"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export interface RevealCleanup {
  disconnect: () => void;
}

/**
 * Animates elements smoothly as they approach the viewport while guaranteeing
 * that elements already visible, skipped via anchor jump, or on tall mobile
 * grids never remain stuck at opacity: 0.
 */
export function registerSafeReveal(
  root: HTMLElement,
  selector: string,
  fromVars: gsap.TweenVars,
  stagger = 0.08
): RevealCleanup {
  const targets = gsap.utils.toArray<HTMLElement>(selector, root);
  if (!targets.length) return { disconnect: () => {} };

  const thresholdY = () => window.innerHeight + 140;
  const pending = new Set<HTMLElement>();
  const observers: IntersectionObserver[] = [];

  const revealElement = (el: HTMLElement, delay = 0) => {
    if (!pending.has(el)) return;
    pending.delete(el);
    gsap.to(el, {
      x: 0,
      y: 0,
      scale: 1,
      opacity: 1,
      duration: 0.65,
      delay,
      ease: "power3.out",
      clearProps: "transform,opacity",
    });
  };

  targets.forEach((el, idx) => {
    const rect = el.getBoundingClientRect();
    if (rect.top <= thresholdY()) return;

    pending.add(el);
    gsap.set(el, fromVars);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          revealElement(el, Math.min(idx * stagger, 0.28));
          observer.disconnect();
        }
      },
      { rootMargin: "140px 0px", threshold: 0 }
    );
    observer.observe(el);
    observers.push(observer);
  });

  if (pending.size === 0) {
    return { disconnect: () => {} };
  }

  const onScrollCheck = () => {
    const limit = thresholdY();
    pending.forEach((el) => {
      if (el.getBoundingClientRect().top <= limit) {
        revealElement(el);
      }
    });
  };

  window.addEventListener("scroll", onScrollCheck, { passive: true });
  const trigger = ScrollTrigger.create({
    trigger: targets[0],
    start: "top 96%",
    once: true,
    onEnter: onScrollCheck,
    onEnterBack: onScrollCheck,
  });

  return {
    disconnect: () => {
      window.removeEventListener("scroll", onScrollCheck);
      observers.forEach((o) => o.disconnect());
      trigger.kill();
    },
  };
}
