"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  SERVICES_DATA,
  WHY_CHOOSE_ITEMS,
  type WhyChooseItem,
} from "@/data/services";
import { registerSafeReveal } from "@/lib/useSectionReveal";
import { ServiceCard } from "./ServiceCard";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

function BenefitIcon({ name }: { name: WhyChooseItem["icon"] }) {
  switch (name) {
    case "cpu":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2.5" />
          <path d="M9 9h6v6H9z" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      );
    case "sliders":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="17" r="2" />
        </svg>
      );
    case "heart-hand":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <path d="M12 19.5s-6.5-4.1-6.5-9.5a4 4 0 0 1 6.5-3.1A4 4 0 0 1 18.5 10c0 5.4-6.5 9.5-6.5 9.5Z" />
        </svg>
      );
    case "crosshair":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2.2" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
      );
  }
}

export function ServicesContent() {
  const rootRef = useRef<HTMLElement>(null);
  const pinStageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressCountRef = useRef<HTMLSpanElement>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const updateProgressIndicator = (ratio: number) => {
    const clamped = Math.min(1, Math.max(0, ratio));
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.08, clamped)})`;
    }
    if (progressCountRef.current) {
      const idx = Math.min(
        SERVICES_DATA.length,
        Math.floor(clamped * SERVICES_DATA.length) + 1
      );
      progressCountRef.current.textContent = String(idx).padStart(2, "0");
    }
  };

  useEffect(() => {
    const root = rootRef.current;
    const pinStage = pinStageRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!root || !pinStage || !viewport || !track) return;

    const mm = gsap.matchMedia();

    // Unified pinned vertical-scroll-to-horizontal animation across Mobile, Tablet, and Desktop
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cleanups: Array<{ disconnect: () => void }> = [];
      let refreshId = 0;

      const ctx = gsap.context(() => {
        cleanups.push(
          registerSafeReveal(root, "[data-services-reveal]", { y: 18, opacity: 0 }, 0.08),
          registerSafeReveal(root, "[data-why-card]", { y: 20, opacity: 0 }, 0.09)
        );

        viewport.scrollLeft = 0;

        const getScrollDistance = () =>
          Math.max(0, track.scrollWidth - viewport.clientWidth);

        const getScrubDuration = () => {
          const distance = getScrollDistance();
          const isCompact = window.innerWidth < 1024;
          return Math.max(520, Math.round(isCompact ? distance * 0.72 : distance));
        };

        gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: pinStage,
            start: "top top",
            end: () => `+=${getScrubDuration()}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.65,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => updateProgressIndicator(self.progress),
          },
        });

        refreshId = requestAnimationFrame(() => {
          ScrollTrigger.refresh();
        });
      }, root);

      return () => {
        cancelAnimationFrame(refreshId);
        cleanups.forEach((c) => c.disconnect());
        ctx.revert();
        gsap.set(track, { clearProps: "transform" });
        updateProgressIndicator(0);
      };
    });

    return () => mm.revert();
  }, []);

  // Accessible fallback progress sync only when reduced-motion uses manual scroll
  const handleReducedMotionScroll = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const maxScroll = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
    updateProgressIndicator(viewport.scrollLeft / maxScroll);
  };

  const handleToggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const totalCountLabel = String(SERVICES_DATA.length).padStart(2, "0");

  return (
    <section
      id="services"
      ref={rootRef}
      aria-label="Suhaas Dental Care Services"
      className="relative w-full overflow-x-clip bg-[linear-gradient(180deg,#325f8f_0%,#1c4269_45%,#224c78_100%)] scroll-mt-[70px]"
    >
      {/* PART 1: PINNED FULL-WIDTH HORIZONTAL SCROLL SHOWCASE (Mobile + Desktop) */}
      <div
        ref={pinStageRef}
        className="relative flex min-h-[100svh] w-full flex-col justify-center pt-[78px] pb-5 sm:pt-[84px] sm:pb-7 lg:pt-[88px] lg:pb-8"
      >
        {/* Decorative lights isolated inside inset layer */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(165,243,252,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(165,243,252,0.05)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_78%_72%_at_55%_45%,#000_25%,transparent_84%)]" />
          <div className="absolute right-[6%] top-[10%] h-[380px] w-[460px] rounded-full bg-cyan-300/14 blur-3xl" />
          <div className="absolute left-[4%] bottom-[12%] h-[320px] w-[320px] rounded-full bg-sky-200/10 blur-3xl" />
        </div>

        {/* Section Heading & Live Horizontal Progress Bar */}
        <div className="relative z-10 mx-auto w-full max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div data-services-reveal className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/12 px-3 py-1 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                  <span className="text-[10px] sm:text-[10.5px] font-medium uppercase tracking-[0.2em] text-cyan-100">
                    OUR SERVICES
                  </span>
                </div>

                {/* Mobile Inline Step Counter beside Eyebrow */}
                <span className="lg:hidden rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.1em] text-white">
                  <span ref={progressCountRef}>01</span> / {totalCountLabel}
                </span>
              </div>

              <h2 className="mt-2 sm:mt-3 text-[25px] sm:text-[38px] lg:text-[44px] font-semibold tracking-[-0.025em] leading-[1.1] text-white drop-shadow-[0_4px_24px_rgba(8,24,44,0.3)]">
                Complete care for every smile.
              </h2>

              <p className="mt-1.5 sm:mt-2.5 max-w-[600px] text-[13px] sm:text-[15px] lg:text-[15.5px] font-normal leading-[1.52] sm:leading-[1.6] text-white/85">
                Specializing in <span className="font-semibold text-white">Dental Implants</span>,{" "}
                <span className="font-semibold text-white">Cosmetic Dentistry</span>, and{" "}
                <span className="font-semibold text-white">Painless Dentistry</span>—alongside
                preventive care, whitening, and clear aligner orthodontics.
              </p>
            </div>

            {/* Unified Horizontal Scroll Progress Bar */}
            <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0 pb-0.5 w-full lg:w-auto">
              <div className="hidden lg:flex items-center gap-3 text-[11.5px] font-medium tracking-[0.14em] uppercase text-cyan-100/85">
                <span>Scroll to explore treatments</span>
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-semibold text-white">
                  {totalCountLabel} Treatments
                </span>
              </div>

              <div
                aria-hidden="true"
                className="h-1.5 w-full sm:w-64 lg:w-56 overflow-hidden rounded-full border border-white/15 bg-[#0f2b48]/70 backdrop-blur-sm"
              >
                <div
                  ref={progressBarRef}
                  style={{ transform: "scaleX(0.08)" }}
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-cyan-300 via-sky-200 to-white shadow-[0_0_12px_rgba(103,232,249,0.75)] transition-transform duration-75"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Horizontal Cards Track (GSAP Scrubbed on Mobile & Desktop) */}
        <div className="relative z-10 mt-4 sm:mt-6 lg:mt-7 w-full">
          <div
            ref={viewportRef}
            onScroll={handleReducedMotionScroll}
            className="w-full motion-safe:overflow-hidden motion-reduce:overflow-x-auto motion-reduce:snap-x motion-reduce:snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div
              ref={trackRef}
              className="flex w-max items-stretch gap-4 sm:gap-6 lg:gap-7 px-5 sm:px-8 lg:px-[max(3rem,calc((100vw-1380px)/2+3rem))] pb-2"
            >
              {SERVICES_DATA.map((service, idx) => (
                <div
                  key={service.id}
                  className="w-[calc(100vw-2.5rem)] sm:w-[390px] md:w-[420px] lg:w-[420px] xl:w-[450px] shrink-0 motion-reduce:snap-center"
                >
                  <ServiceCard
                    service={service}
                    indexLabel={String(idx + 1).padStart(2, "0")}
                    isExpanded={expandedId === service.id}
                    onToggleExpand={handleToggleExpand}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* PART 2: WHY PATIENTS CHOOSE SUHAAS DENTAL CARE (Natural vertical flow after pin releases) */}
      <div className="relative w-full bg-gradient-to-b from-[#224c78] to-[#275482] py-14 sm:py-16 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_20%,rgba(143,225,255,0.12),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div data-services-reveal className="mx-auto max-w-[680px] text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90">
              THE SUHAAS DIFFERENCE
            </p>
            <h3 className="mt-3 text-[28px] sm:text-[36px] lg:text-[40px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
              Why patients choose Suhaas Dental Care.
            </h3>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div key={item.id} data-why-card className="h-full">
                <article className="group flex h-full flex-col rounded-3xl border border-white/20 bg-white/10 p-6 sm:p-7 backdrop-blur-lg shadow-[0_18px_44px_rgba(7,24,44,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/15 hover:shadow-[0_24px_54px_rgba(34,211,238,0.18)]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#113557]/75 text-cyan-100 shadow-[0_8px_20px_rgba(6,22,40,0.24)] transition-transform duration-300 group-hover:scale-105 group-hover:text-white">
                    <BenefitIcon name={item.icon} />
                  </span>

                  <h4 className="mt-5 text-[17.5px] font-semibold tracking-[-0.015em] text-white">
                    {item.title}
                  </h4>

                  <p className="mt-2.5 text-[14px] leading-[1.65] text-white/80">
                    {item.description}
                  </p>

                  <div aria-hidden="true" className="mt-auto pt-5">
                    <div className="h-[1.5px] w-10 rounded-full bg-gradient-to-r from-cyan-200/80 to-transparent transition-all duration-300 group-hover:w-16" />
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}