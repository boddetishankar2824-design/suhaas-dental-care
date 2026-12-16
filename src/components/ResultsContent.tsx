"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  RESULT_CATEGORIES,
  SMILE_RESULTS_DATA,
  TRANSFORMATION_BENEFITS,
  type ResultCategory,
  type TransformationBenefit,
} from "@/data/results";
import { BeforeAfterSlider } from "./BeforeAfterSlider";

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
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] =
    useState<ResultCategory>("All Results");
  const hasInteractedFilter = useRef(false);

  const filteredResults = useMemo(() => {
    if (activeCategory === "All Results") return SMILE_RESULTS_DATA;
    return SMILE_RESULTS_DATA.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  // Initial Hero & ScrollTrigger reveals (reusing single existing global Lenis instance)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    const observers: IntersectionObserver[] = [];

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl
        .from("[data-results-eyebrow]", {
          y: 16,
          opacity: 0,
          duration: 0.65,
          clearProps: "transform,opacity",
        })
        .from(
          "[data-results-title]",
          { y: 24, opacity: 0, duration: 0.85, clearProps: "transform,opacity" },
          "-=0.4"
        )
        .from(
          "[data-results-sub]",
          { y: 18, opacity: 0, duration: 0.75, clearProps: "transform,opacity" },
          "-=0.5"
        )
        .from(
          "[data-results-hero-media]",
          {
            y: 26,
            scale: 0.97,
            opacity: 0,
            duration: 0.95,
            clearProps: "transform,opacity",
          },
          "-=0.55"
        );

      const revealGroup = (
        selector: string,
        triggerSelector: string,
        fromVars: gsap.TweenVars,
        stagger = 0
      ) => {
        const targets = gsap.utils.toArray<HTMLElement>(selector, root);
        const triggerEl = root.querySelector<HTMLElement>(triggerSelector) ?? targets[0];
        if (!targets.length || !triggerEl) return;

        const rect = triggerEl.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.92) return;

        let revealed = false;
        gsap.set(targets, fromVars);

        const playReveal = () => {
          if (revealed) return;
          revealed = true;
          gsap.to(targets, {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.75,
            stagger,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        };

        ScrollTrigger.create({
          trigger: triggerEl,
          start: "top 92%",
          once: true,
          onEnter: playReveal,
          onEnterBack: playReveal,
        });

        const observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              playReveal();
              observer.disconnect();
            }
          },
          { threshold: 0.05 }
        );
        observer.observe(triggerEl);
        observers.push(observer);
      };

      revealGroup("[data-results-filters]", "[data-section-gallery]", {
        y: 18,
        opacity: 0,
      });
      revealGroup(
        "[data-result-card]",
        "[data-results-grid]",
        { y: 24, opacity: 0 },
        0.1
      );
      revealGroup(
        "[data-benefits-header]",
        "[data-section-benefits]",
        { y: 18, opacity: 0 },
        0.08
      );
      revealGroup(
        "[data-benefit-card]",
        "[data-benefits-grid]",
        { y: 22, opacity: 0 },
        0.12
      );
      revealGroup("[data-results-cta]", "[data-section-results-cta]", {
        y: 22,
        scale: 0.98,
        opacity: 0,
      });

      const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh());
      return () => {
        cancelAnimationFrame(refreshId);
        observers.forEach((o) => o.disconnect());
      };
    }, root);

    return () => {
      observers.forEach((o) => o.disconnect());
      mm.revert();
    };
  }, []);

  // Animate filtered gallery cards cleanly when switching treatment categories
  useEffect(() => {
    if (!hasInteractedFilter.current) return;
    const grid = gridRef.current;
    if (!grid) return;

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => cancelAnimationFrame(rafId);
    }

    const cards = grid.querySelectorAll<HTMLElement>("[data-result-card]");
    const tween = gsap.fromTo(
      cards,
      { y: 18, opacity: 0, scale: 0.98 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.45,
        stagger: 0.07,
        ease: "power2.out",
        clearProps: "transform,opacity",
      }
    );

    return () => {
      cancelAnimationFrame(rafId);
      tween.kill();
    };
  }, [activeCategory]);

  const handleSelectCategory = (category: ResultCategory) => {
    hasInteractedFilter.current = true;
    setActiveCategory(category);
  };

  return (
    <div ref={rootRef} className="relative w-full overflow-hidden">
      {/* SECTION 1: HERO (Centered Editorial + Panoramic Smile Showcase) */}
      <section
        aria-label="Suhaas Dental Care Smile Gallery Hero"
        className="relative -mt-[70px] w-full overflow-hidden bg-[linear-gradient(180deg,#25507c_0%,#497db0_48%,#5e93c4_100%)] pt-[104px] sm:pt-[118px] lg:pt-[126px] pb-14 sm:pb-16 lg:pb-20"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/2 top-[18%] h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-cyan-200/24 blur-3xl" />
          <div className="hero-light-shaft absolute right-[12%] top-[10%] h-[78%] w-[9%] opacity-35 blur-2xl" />
          <div className="hero-light-shaft absolute left-[10%] top-[14%] h-[74%] w-[8%] opacity-25 blur-2xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12 text-center">
          <div
            data-results-eyebrow
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-4 py-1.5 backdrop-blur-md"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-200 shadow-[0_0_8px_#a5f3fc]" />
            <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/90">
              RESULTS • SMILE GALLERY
            </span>
          </div>

          <h1
            data-results-title
            className="mt-4 text-[36px] sm:text-[50px] lg:text-[58px] font-semibold tracking-[-0.025em] leading-[1.08] text-white drop-shadow-[0_4px_24px_rgba(11,36,64,0.24)]"
          >
            Every smile has a story.
          </h1>

          <p
            data-results-sub
            className="mx-auto mt-4 max-w-[610px] text-[15px] sm:text-[16.5px] font-normal leading-[1.65] text-white/88"
          >
            Explore how digital smile design, conservative restorations, and gentle orthodontic
            planning work together for balanced, natural-looking confidence.
          </p>

          {/* Panoramic Editorial Smile Visual */}
          <div
            data-results-hero-media
            className="relative mx-auto mt-9 max-w-[940px]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-[36px] bg-[radial-gradient(circle_at_50%_50%,rgba(165,243,252,0.34),transparent_72%)] blur-2xl"
            />

            <div className="relative overflow-hidden rounded-[28px] border border-white/30 bg-white/12 p-2 sm:p-2.5 backdrop-blur-xl shadow-[0_28px_70px_rgba(8,29,51,0.3)]">
              <div className="relative aspect-[16/8.5] sm:aspect-[16/7.6] w-full overflow-hidden rounded-[22px]">
                <Image
                  src="/images/results-hero.webp"
                  alt="Radiant natural dental smile showcase at Suhaas Dental Care"
                  width={1280}
                  height={720}
                  preload={true}
                  sizes="(max-width: 1024px) 100vw, 940px"
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d2a47]/65 via-transparent to-cyan-100/10"
                />

                <div className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/22 bg-[#0d2945]/72 px-4 py-2.5 text-left backdrop-blur-md">
                  <span className="text-[12px] sm:text-[13px] font-medium text-white">
                    Natural Aesthetics • Functional Harmony
                  </span>
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-cyan-200/90">
                    Interactive Previews Below
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 & 3: TREATMENT CATEGORY FILTERS + BEFORE & AFTER GALLERY */}
      <section
        id="smile-gallery"
        data-section-gallery
        aria-label="Before and After Smile Gallery"
        className="relative w-full bg-gradient-to-b from-[#5e93c4] via-[#346492] to-[#1a3d61] py-14 sm:py-18 lg:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_20%,rgba(143,225,255,0.16),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          {/* Filter Controls */}
          <div data-results-filters className="flex flex-col items-center text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-100/90">
              BEFORE & AFTER PREVIEWS
            </p>
            <h2 className="mt-2.5 text-[28px] sm:text-[36px] lg:text-[42px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
              Compare treatment possibilities.
            </h2>

            {/* Honest placeholder disclosure */}
            <p className="mt-3 max-w-[660px] rounded-full border border-white/18 bg-[#0f2f4f]/45 px-4 py-1.5 text-[12px] sm:text-[12.5px] text-cyan-100/85 backdrop-blur-md">
              Illustrative placeholder previews only — genuine Suhaas Dental Care clinical
              photography will appear here when provided.
            </p>

            {/* Category Filter Pills */}
            <div
              role="group"
              aria-label="Filter results by treatment category"
              className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 rounded-3xl border border-white/18 bg-[#123659]/48 p-2 backdrop-blur-xl shadow-[0_14px_34px_rgba(8,28,50,0.2)]"
            >
              {RESULT_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectCategory(category)}
                    className={`cursor-pointer rounded-full px-4 py-2 sm:px-5 sm:py-2.5 text-[12.5px] sm:text-[13.5px] font-medium transition-all duration-250 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80 ${
                      isActive
                        ? "bg-white text-[#103354] shadow-[0_8px_22px_rgba(165,243,252,0.3)]"
                        : "text-white/82 hover:bg-white/14 hover:text-white"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <p
              aria-live="polite"
              className="mt-4 text-[12.5px] font-medium tracking-[0.04em] text-cyan-100/80"
            >
              Showing {filteredResults.length}{" "}
              {filteredResults.length === 1 ? "preview" : "previews"}
              {activeCategory !== "All Results" ? ` in ${activeCategory}` : ""}
            </p>
          </div>

          {/* Before & After Comparison Cards Grid */}
          <div
            ref={gridRef}
            data-results-grid
            className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7"
          >
            {filteredResults.map((item) => (
              <div key={item.id} data-result-card className="h-full">
                <article className="group flex h-full flex-col overflow-hidden rounded-[26px] border border-white/22 bg-white/11 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.24),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:border-cyan-200/45 hover:bg-white/14 hover:shadow-[0_26px_58px_rgba(34,211,238,0.18)]">
                  {/* Interactive Before/After Slider */}
                  <BeforeAfterSlider
                    beforeSrc={item.beforeImage}
                    beforeAlt={item.beforeAlt}
                    afterSrc={item.afterImage}
                    afterAlt={item.afterAlt}
                    label={item.title}
                    initialPosition={item.defaultSliderPosition ?? 50}
                  />

                  {/* Card Details */}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-cyan-200/30 bg-[#0e2d4b]/65 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-cyan-100">
                        {item.category}
                      </span>
                      <span className="text-[11px] font-medium text-white/65">
                        Illustrative Preview
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-[18.5px] font-semibold tracking-[-0.015em] text-white">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-[14px] leading-[1.6] text-white/80">
                      {item.summary}
                    </p>

                    <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/12 text-[12px] font-medium text-cyan-100/80">
                      <span>Drag slider or use arrow keys</span>
                      <span aria-hidden="true">↔</span>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: WHY SMILE TRANSFORMATIONS MATTER */}
      <section
        id="why-transformations-matter"
        data-section-benefits
        aria-label="Why Smile Transformations Matter"
        className="relative w-full bg-gradient-to-b from-[#1a3d61] via-[#275582] to-[#3f72a4] py-14 sm:py-18 lg:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(52%_45%_at_50%_50%,rgba(143,225,255,0.14),transparent_74%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[660px] text-center">
            <p
              data-benefits-header
              className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90"
            >
              LASTING IMPACT
            </p>
            <h2
              data-benefits-header
              className="mt-3 text-[28px] sm:text-[38px] lg:text-[44px] font-semibold tracking-[-0.025em] leading-[1.12] text-white"
            >
              Why smile transformations matter.
            </h2>
          </div>

          <div
            data-benefits-grid
            className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3"
          >
            {TRANSFORMATION_BENEFITS.map((benefit) => (
              <div key={benefit.id} data-benefit-card className="h-full">
                <article className="group flex h-full flex-col rounded-3xl border border-white/22 bg-white/12 p-7 sm:p-8 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/16 hover:shadow-[0_26px_58px_rgba(34,211,238,0.18)]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/70 text-cyan-100 shadow-[0_8px_20px_rgba(8,29,51,0.24)] transition-transform duration-300 group-hover:scale-105 group-hover:text-white">
                    <BenefitIcon name={benefit.icon} />
                  </span>

                  <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.015em] text-white">
                    {benefit.title}
                  </h3>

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
        </div>
      </section>

      {/* SECTION 5: CLOSING CTA */}
      <section
        id="results-consultation"
        data-section-results-cta
        aria-label="Book a Consultation"
        className="relative w-full bg-gradient-to-b from-[#3f72a4] to-[#5788b7] pt-4 pb-16 sm:pb-20 lg:pb-24"
      >
        <div className="relative z-10 mx-auto max-w-[1140px] px-5 sm:px-8 lg:px-12">
          <div
            data-results-cta
            className="relative overflow-hidden rounded-[32px] border border-white/25 bg-[#113557]/78 px-6 py-12 sm:px-12 sm:py-16 text-center backdrop-blur-xl shadow-[0_30px_70px_rgba(8,28,50,0.34),inset_0_1px_0_rgba(255,255,255,0.2)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-[240px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/20 blur-3xl"
            />

            <p className="relative text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90">
              SUHAAS DENTAL CARE
            </p>

            <h2 className="relative mt-3 text-[28px] sm:text-[38px] lg:text-[44px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
              Your smile transformation starts here.
            </h2>

            <p className="relative mx-auto mt-4 max-w-[540px] text-[14.5px] sm:text-[16px] leading-[1.65] text-white/82">
              Book a personalized consultation to explore digital smile planning and gentle
              treatment options crafted around your goals.
            </p>

            <div className="relative mt-8 flex justify-center">
              <Link
                href="/book-appointment"
                className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-8 py-4 text-[14.5px] font-semibold tracking-[0.01em] text-[#103354] shadow-[0_16px_38px_rgba(6,22,40,0.3)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5 hover:shadow-[0_20px_44px_rgba(165,243,252,0.35)] active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/90"
              >
                <span>Book a Consultation</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#103354] opacity-75 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
