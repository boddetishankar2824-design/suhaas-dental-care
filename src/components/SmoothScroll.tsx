"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;
let scrollLockedByOverlay = false;

export function setSmoothScrollLocked(locked: boolean) {
  scrollLockedByOverlay = locked;
  if (!activeLenis) return;
  if (locked) {
    activeLenis.stop();
  } else {
    activeLenis.start();
    ScrollTrigger.refresh();
    activeLenis.resize();
    if (typeof window !== "undefined" && window.location.hash) {
      requestAnimationFrame(() => {
        scrollToSection(window.location.hash);
      });
    }
  }
}

/**
 * Smoothly scroll to a specific DOM element using the single global Lenis instance.
 */
export function scrollToElement(
  el: HTMLElement | null,
  offset = -70,
  options?: { immediate?: boolean }
) {
  if (typeof window === "undefined" || !el) return;

  if (activeLenis) {
    // Sync Lenis bounds in case pin spacers or Suspense content just updated height
    activeLenis.resize();
    // Lenis subtracts CSS scroll-margin-top automatically; neutralize to avoid double offset
    const scrollMargin =
      Number.parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const adjustedOffset = offset + scrollMargin;
    activeLenis.scrollTo(el, {
      offset: adjustedOffset,
      duration: options?.immediate ? 0 : 1.0,
      immediate: options?.immediate ?? false,
    });
  } else {
    const docMax = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const rawTop = el.getBoundingClientRect().top + window.scrollY + offset;
    const top = Math.min(Math.max(0, rawTop), docMax);
    window.scrollTo({ top, behavior: "auto" });
  }
}

/**
 * Smoothly scroll to a section ID (e.g. "#about" or "about") using the single
 * global Lenis instance when active, or native scrollTo for reduced motion.
 */
export function scrollToSection(
  target: string,
  options?: { immediate?: boolean }
) {
  if (typeof window === "undefined") return;
  const id = target.startsWith("#") ? target.slice(1) : target;
  if (!id) return;
  const el = document.getElementById(id);
  if (!el) return;

  const offset = id === "home" ? 0 : -70;
  scrollToElement(el, offset, options);
}

export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const isInitialMountRef = useRef(true);
  const isPopStateRef = useRef(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onPopState = () => {
      isPopStateRef.current = true;
    };
    window.addEventListener("popstate", onPopState);

    const onHashChange = () => {
      if (window.location.hash) {
        requestAnimationFrame(() => {
          ScrollTrigger.refresh();
          activeLenis?.resize();
          scrollToSection(window.location.hash);
        });
      }
    };
    window.addEventListener("hashchange", onHashChange);

    // Watch document body height changes (e.g. Suspense streams, multi-step forms)
    let resizeRaf = 0;
    const bodyObserver = new ResizeObserver(() => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        activeLenis?.resize();
      });
    });
    if (document.body) {
      bodyObserver.observe(document.body);
    }

    if (motionQuery.matches || lenisRef.current) {
      return () => {
        window.removeEventListener("popstate", onPopState);
        window.removeEventListener("hashchange", onHashChange);
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        bodyObserver.disconnect();
      };
    }

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false, // Preserve crisp native touch/swipe on mobile & tablet
      allowNestedScroll: true, // Keep nested textareas, selects, drawers, and modals scrollable
      stopInertiaOnNavigate: true,
      respectReducedMotion: true,
      autoRaf: false,
    });

    lenisRef.current = lenis;
    activeLenis = lenis;
    if (scrollLockedByOverlay) {
      lenis.stop();
    }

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
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("hashchange", onHashChange);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      bodyObserver.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
      activeLenis = null;
    };
  }, []);

  // Synchronize scroll position, cross-route hash targets, and ScrollTrigger across route transitions
  useEffect(() => {
    const isInitial = isInitialMountRef.current;
    isInitialMountRef.current = false;

    const wasPopState = isPopStateRef.current;
    isPopStateRef.current = false;

    const hash = window.location.hash;

    // On forward client navigation without a hash, start cleanly at top immediately
    if (!isInitial && !wasPopState && !hash) {
      if (activeLenis) {
        activeLenis.scrollTo(0, { immediate: true, force: true });
      } else {
        window.scrollTo(0, 0);
      }
    }

    let raf1 = 0;
    let raf2 = 0;
    let settledTimer: ReturnType<typeof setTimeout> | null = null;

    // Wait two frames so route children mount ScrollTriggers and pin spacers before computing targets
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
        activeLenis?.resize();

        if (hash && !scrollLockedByOverlay) {
          scrollToSection(hash);
        } else if (wasPopState && activeLenis) {
          // Sync Lenis internal scroll coordinates with browser-restored scrollY on Back/Forward
          activeLenis.scrollTo(window.scrollY, { immediate: true, force: true });
        }

        // Secondary refresh after async images / Clerk Suspense settle
        settledTimer = setTimeout(() => {
          ScrollTrigger.refresh();
          activeLenis?.resize();
        }, 180);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (settledTimer) clearTimeout(settledTimer);
    };
  }, [pathname]);

  return null;
}
