"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;

/**
 * Smoothly scroll to a specific DOM element using the active Lenis instance.
 */
export function scrollToElement(el: HTMLElement | null, offset = -70) {
  if (typeof window === "undefined" || !el) return;
  if (activeLenis) {
    activeLenis.scrollTo(el, { offset, duration: 1.0 });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: "auto" });
  }
}

/**
 * Smoothly scroll to a section ID (e.g. "#about" or "about") using the single
 * global Lenis instance when active, or native scrollIntoView for reduced motion.
 */
export function scrollToSection(target: string) {
  if (typeof window === "undefined") return;
  const id = target.startsWith("#") ? target.slice(1) : target;
  const el = document.getElementById(id);
  if (!el) return;

  const offset = id === "home" ? 0 : -70;
  scrollToElement(el, offset);
}

export function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches || lenisRef.current) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
      autoRaf: false,
    });

    lenisRef.current = lenis;
    activeLenis = lenis;

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches && lenisRef.current) {
        gsap.ticker.remove(onTick);
        lenisRef.current.off("scroll", onScroll);
        lenisRef.current.destroy();
        lenisRef.current = null;
        activeLenis = null;
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
      activeLenis = null;
    };
  }, []);

  return null;
}
