"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export interface RevealCleanup {
  disconnect: () => void;
}

interface ViewportRevealConfig {
  fromVars: gsap.TweenVars;
  toVars: gsap.TweenVars;
  duration: number;
  fastDuration: number;
  stagger: number;
  maxDelay: number;
  clearProps: string;
}

/**
 * Shared scroll-reveal helper wrapping GSAP ScrollTrigger (`once: true`) inside
 * an isolated gsap.context(), paired with IntersectionObserver and scroll
 * fail-safes so fast scrolling or anchor jumps never trap elements offscreen.
 */
function createViewportReveal(
  root: HTMLElement,
  selector: string,
  config: ViewportRevealConfig
): RevealCleanup {
  const targets = gsap.utils.toArray<HTMLElement>(selector, root);
  if (!targets.length) return { disconnect: () => {} };

  const thresholdY = () => window.innerHeight + 120;
  const pending = new Set<HTMLElement>();
  const observers: IntersectionObserver[] = [];

  const ctx = gsap.context(() => {
    const revealElement = (
      el: HTMLElement,
      delay = 0,
      duration = config.duration
    ) => {
      if (!pending.has(el)) return;
      pending.delete(el);
      gsap.to(el, {
        ...config.toVars,
        duration,
        delay,
        ease: "power3.out",
        clearProps: config.clearProps,
      });
    };

    targets.forEach((el, idx) => {
      if (el.getBoundingClientRect().top <= thresholdY()) return;

      pending.add(el);
      gsap.set(el, config.fromVars);

      ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: () =>
          revealElement(el, Math.min(idx * config.stagger, config.maxDelay)),
        onEnterBack: () => revealElement(el, 0),
      });

      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            revealElement(el, Math.min(idx * config.stagger, config.maxDelay));
            observer.disconnect();
          }
        },
        { rootMargin: "120px 0px", threshold: 0 }
      );
      observer.observe(el);
      observers.push(observer);
    });
  }, root);

  if (pending.size === 0) {
    ctx.revert();
    return { disconnect: () => {} };
  }

  const onScrollCheck = () => {
    const limit = thresholdY();
    pending.forEach((el) => {
      if (el.getBoundingClientRect().top <= limit) {
        pending.delete(el);
        gsap.to(el, {
          ...config.toVars,
          duration: config.fastDuration,
          ease: "power3.out",
          clearProps: config.clearProps,
        });
      }
    });
  };

  window.addEventListener("scroll", onScrollCheck, { passive: true });

  return {
    disconnect: () => {
      window.removeEventListener("scroll", onScrollCheck);
      observers.forEach((o) => o.disconnect());
      ctx.revert();
    },
  };
}

/**
 * Animates elements smoothly once as they enter the viewport.
 */
export function registerSafeReveal(
  root: HTMLElement,
  selector: string,
  fromVars: gsap.TweenVars,
  stagger = 0.08
): RevealCleanup {
  return createViewportReveal(root, selector, {
    fromVars,
    toVars: { x: 0, y: 0, scale: 1, opacity: 1 },
    duration: 0.72,
    fastDuration: 0.6,
    stagger,
    maxDelay: 0.28,
    clearProps: "transform,opacity",
  });
}

/**
 * Polished clip-path + subtle scale reveal for framed dental photography.
 * Uses a mild initial inset + scale so images remain legible even mid-transition.
 */
export function registerClipReveal(
  root: HTMLElement,
  selector: string,
  stagger = 0.08
): RevealCleanup {
  return createViewportReveal(root, selector, {
    fromVars: {
      clipPath: "inset(8% 0% 8% 0% round 22px)",
      scale: 1.04,
      opacity: 0.15,
    },
    toVars: {
      clipPath: "inset(0% 0% 0% 0% round 22px)",
      scale: 1,
      opacity: 1,
    },
    duration: 0.85,
    fastDuration: 0.65,
    stagger,
    maxDelay: 0.2,
    clearProps: "clipPath,transform,opacity",
  });
}
