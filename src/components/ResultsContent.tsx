"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  SMILE_RESULTS_DATA,
  TRANSFORMATION_BENEFITS,
  type TransformationBenefit,
} from "@/data/results";
import { registerClipReveal, registerSafeReveal } from "@/lib/useSectionReveal";
import { BeforeAfterSlider, type ComparisonSlide } from "./BeforeAfterSlider";
import { scrollToElement } from "./SmoothScroll";
import { DentalGridLayer } from "./DentalGridLayer";

gsap.registerPlugin(ScrollTrigger);

function BenefitIcon({ name }: { name: TransformationBenefit["icon"] }) {
  switch (name) {
    case "sparkle":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <path d="M12 3l1.7 4.6L18 9.3l-4.3 1.7L12 15.6l-1.7-4.6L6 9.3l4.3-1.7L12 3Z" />
          <path d="M18.5 15.5l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z" />
        </svg>
      );
    case "shield":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <path d="M12 3l6.5 2.8v5.6c0 4.5-2.8 8.2-6.5 9.6-3.7-1.4-6.5-5.1-6.5-9.6V5.8L12 3Z" />
          <path d="m9.2 12.2 1.9 1.9 3.8-4" />
        </svg>
      );
    case "compass":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <polygon points="15.2 8.8 13.4 13.4 8.8 15.2 10.6 10.6 15.2 8.8" />
        </svg>
      );
  }
}

export function ResultsContent() {
  const rootRef = useRef<HTMLElement>(null);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const comparisonSlides: ComparisonSlide[] = useMemo(
    () =>
      SMILE_RESULTS_DATA.map((item) => ({
        id: item.id,
        label: item.title,
        beforeSrc: item.beforeImage,
        beforeAlt: item.beforeAlt,
        afterSrc: item.afterImage,
        afterAlt: item.afterAlt,
      })),
    []
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    // Header and bottom benefit reveals on all screen sizes (respecting reduced-motion only)
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cleanups: Array<{ disconnect: () => void }> = [];
      const ctx = gsap.context(() => {
        cleanups.push(
          registerSafeReveal(root, "[data-results-reveal]", { y: 18, opacity: 0 }, 0.08),
          registerSafeReveal(root, "[data-story-step]", { y: 18 }, 0.08),
          registerClipReveal(root, "[data-results-clip]", 0.06),
          registerSafeReveal(root, "[data-benefit-card]", { y: 20, opacity: 0 }, 0.09)
        );
      }, root);

      return () => {
        cleanups.forEach((c) => c.disconnect());
        ctx.revert();
      };
    });

    // Scroll-triggered active result switching across BOTH mobile & desktop viewports
    const switchCtx = gsap.context(() => {
      stepRefs.current.forEach((el, idx) => {
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: () => (window.innerWidth >= 1024 ? "top 58%" : "top 74%"),
          end: () => (window.innerWidth >= 1024 ? "bottom 42%" : "bottom 48%"),
          invalidateOnRefresh: true,
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        });
      });
    }, root);

    const refreshId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(refreshId);
      switchCtx.revert();
      mm.revert();
    };
  }, []);

  const handleSelectStep = (idx: number, shouldScroll = false) => {
    setActiveIndex(idx);
    if (shouldScroll) {
      const offset =
        typeof window === "undefined" || window.innerWidth >= 1024
          ? -104
          : window.innerWidth < 640
          ? -356
          : -416;
      scrollToElement(stepRefs.current[idx] ?? null, offset);
    }
  };

  const activeItem = SMILE_RESULTS_DATA[activeIndex] ?? SMILE_RESULTS_DATA[0];

  return (
    <section
      id="results"
      ref={rootRef}
      aria-label="Results and Smile Gallery"
      className="relative w-full overflow-x-clip bg-[linear-gradient(180deg,#275482_0%,#346495_34%,#26517e_74%,#204872_100%)] py-16 sm:py-20 lg:py-24 scroll-mt-[70px]"
    >
      {/* Ambient backdrop lights isolated so CSS sticky works on desktop and mobile */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <DentalGridLayer />
        <div className="absolute left-1/2 top-[12%] h-[400px] w-[720px] -translate-x-1/2 rounded-full bg-cyan-200/18 blur-3xl" />
        <div className="hero-light-shaft absolute right-[10%] top-[8%] h-[48%] w-[10%] opacity-30 blur-2xl" />
        <div className="absolute left-[4%] bottom-[24%] h-[360px] w-[360px] rounded-full bg-cyan-300/12 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {/* SECTION HEADER */}
        <div data-results-reveal className="mx-auto max-w-[780px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-4 py-1.5 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-200 shadow-[0_0_8px_#a5f3fc]" />
            <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/90">
              RESULTS • SMILE GALLERY
            </span>
          </div>

          <h2 className="mt-4 text-[32px] sm:text-[44px] lg:text-[50px] font-semibold tracking-[-0.025em] leading-[1.08] text-white drop-shadow-[0_4px_24px_rgba(11,36,64,0.24)]">
            Every smile has a story.
          </h2>

          <p className="mx-auto mt-4 max-w-[610px] text-[15px] sm:text-[16.5px] font-normal leading-[1.65] text-white/88">
            Explore how digital smile design, conservative restorations, and gentle orthodontic
            planning work together for balanced, natural-looking confidence.
          </p>

          <p className="mx-auto mt-4 inline-block rounded-full border border-white/18 bg-[#0f2f4f]/48 px-4 py-1.5 text-[12px] sm:text-[12.5px] text-cyan-100/88 backdrop-blur-md">
            Illustrative placeholder previews only — genuine Suhaas Dental Care clinical photography
            will appear here when provided.
          </p>

          {/* Treatment Category Selector Tabs (Works on Mobile & Desktop) */}
          <div className="mt-7 flex justify-center">
            <div
              role="tablist"
              aria-label="Jump to treatment preview"
              className="flex max-w-full overflow-x-auto items-center gap-1.5 sm:gap-2 rounded-full border border-white/18 bg-[#123659]/52 p-1.5 backdrop-blur-xl shadow-[0_12px_30px_rgba(8,28,50,0.2)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SMILE_RESULTS_DATA.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectStep(idx, true)}
                    className={`shrink-0 cursor-pointer rounded-full px-3.5 py-2 sm:px-4 text-[12px] sm:text-[12.5px] font-medium transition-all duration-250 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80 ${
                      isSelected
                        ? "bg-white text-[#103354] shadow-[0_8px_20px_rgba(165,243,252,0.3)]"
                        : "text-white/80 hover:bg-white/14 hover:text-white"
                    }`}
                  >
                    {item.category}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* UNIFIED STICKY STORYTELLING STAGE (Block sticky flow on Mobile, 52/48 grid on Desktop) */}
        <div className="mt-8 sm:mt-10 lg:mt-12 block lg:grid lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:items-start lg:gap-12 xl:gap-14">
          {/* STICKY INTERACTIVE BEFORE & AFTER SLIDER SHOWCASE */}
          <div className="sticky top-[74px] sm:top-[82px] lg:top-[94px] [@media(max-height:540px)]:static z-20 mb-8 lg:mb-0">
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 lg:-inset-4 rounded-[34px] bg-[radial-gradient(circle_at_50%_45%,rgba(165,243,252,0.28),transparent_72%)] blur-2xl"
              />

              <div className="relative rounded-[24px] sm:rounded-[30px] border border-white/28 bg-[#1d456f]/86 lg:bg-white/12 p-2 sm:p-3 backdrop-blur-xl shadow-[0_24px_64px_rgba(7,24,44,0.42),inset_0_1px_0_rgba(255,255,255,0.24)]">
                <span aria-hidden="true" className="holo-node pointer-events-none absolute -top-1.5 -left-1.5 h-3.5 w-3.5 rounded-full" />
                <span aria-hidden="true" className="holo-node pointer-events-none absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full" />

                <div className="overflow-hidden rounded-[18px] sm:rounded-[22px] border border-white/16">
                  <BeforeAfterSlider
                    slides={comparisonSlides}
                    activeIndex={activeIndex}
                    aspectClassName="h-[175px] sm:h-[225px] lg:h-auto lg:aspect-[16/11]"
                    sizes="(max-width: 1023px) 100vw, 48vw"
                  />
                </div>

                {/* Active Result Summary Footer */}
                <div className="mt-2 sm:mt-3 rounded-[16px] sm:rounded-[20px] border border-white/16 bg-[#0d2844]/82 px-3.5 py-2.5 sm:p-4 lg:p-5 backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="shrink-0 rounded-full border border-cyan-200/40 bg-cyan-300/14 px-2 py-0.5 text-[10.5px] sm:text-[11px] font-semibold tracking-[0.12em] text-cyan-100">
                        {String(activeIndex + 1).padStart(2, "0")} /{" "}
                        {String(SMILE_RESULTS_DATA.length).padStart(2, "0")}
                      </span>
                      <span className="truncate text-[10.5px] sm:text-[11.5px] font-medium uppercase tracking-[0.14em] text-cyan-200/90">
                        {activeItem.category}
                      </span>
                    </div>

                    <span className="shrink-0 text-[11px] font-medium text-white/75">
                      Drag divider ↔
                    </span>
                  </div>

                  <h3 className="mt-1.5 sm:mt-2 text-[16px] sm:text-[19px] lg:text-[20px] font-semibold tracking-[-0.015em] text-white">
                    {activeItem.title}
                  </h3>
                  <p className="hidden sm:block mt-1 text-[13px] lg:text-[13.5px] leading-[1.55] text-white/82">
                    {activeItem.summary}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* SCROLLING TREATMENT STORY BLOCKS */}
          <div className="relative z-10 flex flex-col gap-6 sm:gap-7 pb-4">
            {SMILE_RESULTS_DATA.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <article
                  key={item.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-story-step={idx}
                  onClick={() => handleSelectStep(idx, false)}
                  className={`group cursor-pointer rounded-[26px] sm:rounded-[28px] border p-5 sm:p-7 backdrop-blur-lg transition-all duration-300 ${
                    isActive
                      ? "border-cyan-200/65 bg-white/16 shadow-[0_26px_62px_rgba(34,211,238,0.2),inset_0_1px_0_rgba(255,255,255,0.26)]"
                      : "border-white/20 bg-white/10 opacity-88 hover:opacity-100 hover:border-white/35 hover:bg-white/14 shadow-[0_18px_44px_rgba(8,28,50,0.22)]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                          isActive
                            ? "bg-cyan-300 text-[#0c2742] shadow-[0_0_14px_rgba(103,232,249,0.75)]"
                            : "border border-white/25 bg-[#0f2f4f]/70 text-cyan-100"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="rounded-full border border-cyan-200/30 bg-[#0e2d4b]/65 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-cyan-100">
                        {item.category}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                        isActive ? "text-cyan-200" : "text-white/62"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive
                            ? "bg-cyan-300 shadow-[0_0_8px_#67e8f9]"
                            : "bg-white/40"
                        }`}
                      />
                      {isActive ? "Active Comparison" : "Illustrative Preview"}
                    </span>
                  </div>

                  <h3 className="mt-3.5 sm:mt-4 text-[19px] sm:text-[21px] font-semibold tracking-[-0.015em] text-white">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-[14px] sm:text-[14.5px] leading-[1.65] text-white/84">
                    {item.summary}
                  </p>

                  {/* Before & After Comparison Thumbnails */}
                  <div className="mt-4 sm:mt-5 grid grid-cols-2 gap-3 sm:gap-3.5">
                    <div
                      data-results-clip
                      className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl sm:rounded-2xl border border-white/20 bg-[#103252]"
                    >
                      <Image
                        src={item.beforeImage}
                        alt={item.beforeAlt}
                        fill
                        loading="eager"
                        sizes="(max-width: 1023px) 44vw, 22vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b223a]/55 via-transparent to-transparent"
                      />
                      <span className="absolute left-2 bottom-2 sm:left-2.5 sm:bottom-2.5 rounded-full border border-white/30 bg-[#0b223a]/78 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                        Before
                      </span>
                    </div>

                    <div
                      data-results-clip
                      className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl sm:rounded-2xl border border-cyan-200/35 bg-[#103252]"
                    >
                      <Image
                        src={item.afterImage}
                        alt={item.afterAlt}
                        fill
                        loading="eager"
                        sizes="(max-width: 1023px) 44vw, 22vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b223a]/55 via-transparent to-transparent"
                      />
                      <span className="absolute left-2 bottom-2 sm:left-2.5 sm:bottom-2.5 rounded-full border border-cyan-200/45 bg-[#0b223a]/78 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-100 backdrop-blur-md">
                        After
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* WHY SMILE TRANSFORMATIONS MATTER */}
        <div className="mt-16 sm:mt-20">
          <div data-results-reveal className="mx-auto max-w-[660px] text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90">
              LASTING IMPACT
            </p>
            <h3 className="mt-3 text-[28px] sm:text-[38px] lg:text-[42px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
              Why smile transformations matter.
            </h3>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TRANSFORMATION_BENEFITS.map((benefit) => (
              <div key={benefit.id} data-benefit-card className="h-full">
                <article className="group flex h-full flex-col rounded-3xl border border-white/22 bg-white/12 p-7 sm:p-8 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/16 hover:shadow-[0_26px_58px_rgba(34,211,238,0.18)]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/70 text-cyan-100 shadow-[0_8px_20px_rgba(8,29,51,0.24)] transition-transform duration-300 group-hover:scale-105 group-hover:text-white">
                    <BenefitIcon name={benefit.icon} />
                  </span>

                  <h4 className="mt-6 text-[19px] font-semibold tracking-[-0.015em] text-white">
                    {benefit.title}
                  </h4>

                  <p className="mt-3 text-[14.5px] leading-[1.65] text-white/82">
                    {benefit.description}
                  </p>

                  <div aria-hidden="true" className="mt-auto pt-6">
                    <div className="h-[1.5px] w-12 rounded-full bg-gradient-to-r from-cyan-200/80 to-transparent transition-all duration-300 group-hover:w-20" />
                  </div>
                </article>
              </div>
            ))}
          </div>

          <div data-results-reveal className="mt-10 flex justify-center">
            <Link
              href="/book-appointment"
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#103354]/94 px-8 py-3.5 text-[14px] font-medium tracking-[0.01em] text-white border border-white/22 shadow-[0_14px_34px_rgba(8,29,51,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md transition-all duration-300 hover:bg-[#15426b] hover:border-cyan-200/50 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(34,211,238,0.26)]"
            >
              <span>Book a Consultation</span>
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/90 opacity-0 -ml-1.5 transition-all duration-300 group-hover:opacity-100 group-hover:ml-0 shadow-[0_0_8px_#67e8f9]" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}