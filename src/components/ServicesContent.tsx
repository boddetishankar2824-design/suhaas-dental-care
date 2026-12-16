"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  SERVICE_CATEGORIES,
  SERVICES_DATA,
  WHY_CHOOSE_ITEMS,
  type ServiceCategory,
  type WhyChooseItem,
} from "@/data/services";
import { ServiceCard } from "./ServiceCard";

gsap.registerPlugin(ScrollTrigger);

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
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] =
    useState<ServiceCategory>("All Services");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const hasInteractedFilter = useRef(false);

  const filteredServices = useMemo(() => {
    if (activeCategory === "All Services") return SERVICES_DATA;
    return SERVICES_DATA.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  // Initial Hero & ScrollTrigger reveals (reusing single existing Lenis instance)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    const observers: IntersectionObserver[] = [];

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl
        .from("[data-services-eyebrow]", {
          y: 16,
          opacity: 0,
          duration: 0.65,
          clearProps: "transform,opacity",
        })
        .from(
          "[data-services-title]",
          { y: 24, opacity: 0, duration: 0.85, clearProps: "transform,opacity" },
          "-=0.4"
        )
        .from(
          "[data-services-sub]",
          { y: 18, opacity: 0, duration: 0.75, clearProps: "transform,opacity" },
          "-=0.5"
        )
        .from(
          "[data-services-cta]",
          { y: 14, opacity: 0, duration: 0.7, clearProps: "transform,opacity" },
          "-=0.45"
        )
        .from(
          "[data-services-hero-media]",
          {
            y: 24,
            scale: 0.97,
            opacity: 0,
            duration: 0.9,
            clearProps: "transform,opacity",
          },
          "-=0.75"
        );

      gsap.fromTo(
        "[data-services-scan]",
        { yPercent: -15, opacity: 0.2 },
        {
          yPercent: 460,
          opacity: 0.75,
          duration: 4.2,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }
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

      revealGroup("[data-filter-bar]", "[data-section-catalog]", {
        y: 18,
        opacity: 0,
      });
      revealGroup(
        "[data-service-card]",
        "[data-services-grid]",
        { y: 24, opacity: 0 },
        0.1
      );
      revealGroup(
        "[data-why-header]",
        "[data-section-why]",
        { y: 18, opacity: 0 },
        0.08
      );
      revealGroup(
        "[data-why-card]",
        "[data-why-grid]",
        { y: 22, opacity: 0 },
        0.1
      );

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

  // Animate filtered cards smoothly and refresh ScrollTrigger whenever category changes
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

    const cards = grid.querySelectorAll<HTMLElement>("[data-service-card]");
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

  const handleSelectCategory = (category: ServiceCategory) => {
    hasInteractedFilter.current = true;
    setActiveCategory(category);
    setExpandedId(null);
  };

  const handleToggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleAnchorScroll = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string
  ) => {
    e.preventDefault();
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div ref={rootRef} className="relative w-full overflow-hidden">
      {/* SECTION 1: HERO (Distinct Deep-Navy Blueprint + 5/7 Panoramic Showcase) */}
      <section
        aria-label="Suhaas Dental Care Services Hero"
        className="relative -mt-[70px] w-full overflow-hidden bg-[linear-gradient(180deg,#1b426b_0%,#2b5d8f_52%,#4279ad_100%)] pt-[104px] sm:pt-[118px] lg:pt-[126px] pb-14 sm:pb-18 lg:pb-20"
      >
        {/* Subtle holographic precision grid + cyan spotlight */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(165,243,252,0.065)_1px,transparent_1px),linear-gradient(90deg,rgba(165,243,252,0.065)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_78%_70%_at_65%_45%,#000_25%,transparent_82%)]" />
          <div className="absolute right-[4%] top-[12%] h-[420px] w-[520px] rounded-full bg-cyan-300/18 blur-3xl" />
          <div className="absolute -left-20 bottom-[10%] h-[320px] w-[320px] rounded-full bg-sky-300/15 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy (5 cols) */}
            <div className="lg:col-span-5 text-center lg:text-left">
              <div data-services-eyebrow className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/12 px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-cyan-100">
                  COMPREHENSIVE TREATMENTS
                </span>
              </div>

              <h1
                data-services-title
                className="mt-4 text-[34px] sm:text-[44px] lg:text-[48px] xl:text-[54px] font-semibold tracking-[-0.025em] leading-[1.08] text-white drop-shadow-[0_4px_24px_rgba(8,24,44,0.3)]"
              >
                Complete care for every smile.
              </h1>

              <p
                data-services-sub
                className="mx-auto lg:mx-0 mt-4 max-w-[490px] text-[15px] sm:text-[16px] font-normal leading-[1.65] text-white/85"
              >
                From preventive general dentistry and gentle restorative therapies to digital smile
                design, orthodontics, and dental implants—planned around comfort and lasting natural
                results.
              </p>

              {/* Interactive Quick-Filter Chips */}
              <div
                data-services-cta
                className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-2"
              >
                {SERVICE_CATEGORIES.filter((c) => c !== "All Services").map((category) => (
                  <a
                    key={category}
                    href="#services-catalog"
                    onClick={(e) => {
                      handleSelectCategory(category);
                      handleAnchorScroll(e, "services-catalog");
                    }}
                    className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[12px] font-medium text-cyan-50/90 backdrop-blur-sm transition-all duration-200 hover:border-cyan-200/50 hover:bg-cyan-300/20 hover:text-white"
                  >
                    {category}
                  </a>
                ))}
              </div>

              <div data-services-cta className="mt-7 flex justify-center lg:justify-start">
                <a
                  href="#services-catalog"
                  onClick={(e) => handleAnchorScroll(e, "services-catalog")}
                  className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold tracking-[0.01em] text-[#103354] shadow-[0_14px_34px_rgba(6,22,40,0.3)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(165,243,252,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
                >
                  <span>Explore All Services</span>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5"
                    aria-hidden="true"
                  >
                    <path d="M8 3.5v9" />
                    <path d="m3.5 8.5 4.5 4.5 4.5-4.5" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Right Large Panoramic Clinical Visual (7 cols) */}
            <div data-services-hero-media className="lg:col-span-7 relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[36px] bg-[radial-gradient(circle_at_55%_45%,rgba(103,232,249,0.28),transparent_72%)] blur-2xl"
              />

              <div className="relative overflow-hidden rounded-[30px] border border-cyan-200/30 bg-[#0d2742]/70 p-2 sm:p-2.5 backdrop-blur-xl shadow-[0_30px_75px_rgba(5,18,34,0.45)]">
                {/* Corner Reticle Brackets */}
                <span aria-hidden="true" className="pointer-events-none absolute left-4 top-4 z-20 h-4 w-4 border-l-2 border-t-2 border-cyan-200/75 rounded-tl" />
                <span aria-hidden="true" className="pointer-events-none absolute right-4 top-4 z-20 h-4 w-4 border-r-2 border-t-2 border-cyan-200/75 rounded-tr" />
                <span aria-hidden="true" className="pointer-events-none absolute left-4 bottom-4 z-20 h-4 w-4 border-l-2 border-b-2 border-cyan-200/75 rounded-bl" />
                <span aria-hidden="true" className="pointer-events-none absolute right-4 bottom-4 z-20 h-4 w-4 border-r-2 border-b-2 border-cyan-200/75 rounded-br" />

                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px]">
                  <Image
                    src="/images/services-hero.webp"
                    alt="Modern dental treatment suite with digital imaging at Suhaas Dental Care"
                    width={1280}
                    height={800}
                    preload={true}
                    sizes="(max-width: 1024px) 100vw, 56vw"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b233d]/82 via-[#103354]/12 to-transparent"
                  />

                  {/* Subtle scanning laser band */}
                  <div
                    aria-hidden="true"
                    data-services-scan
                    className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-cyan-300/18 to-transparent border-b border-cyan-200/40"
                  />

                  {/* Integrated Glass Dock inside frame */}
                  <div className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/20 bg-[#0d2844]/72 px-4 py-3 backdrop-blur-md">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                      <span className="text-[12.5px] sm:text-[13px] font-semibold text-white">
                        Suhaas Clinical Suite
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-[12px] font-medium tracking-[0.04em] text-cyan-100/85">
                      Digital Diagnostics &nbsp;•&nbsp; Enamel-Safe Care &nbsp;•&nbsp; Precision Restorations
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 & SECTION 3: CATEGORY FILTERS + SERVICES GRID */}
      <section
        id="services-catalog"
        data-section-catalog
        aria-label="Dental Services Catalog"
        className="relative w-full bg-gradient-to-b from-[#4279ad] via-[#346391] to-[#20456c] py-14 sm:py-18 lg:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_22%,rgba(143,225,255,0.16),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          {/* Section 2: Interactive Category Filter Bar */}
          <div data-filter-bar className="flex flex-col items-center text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-100/90">
              EXPLORE TREATMENTS
            </p>
            <h2 className="mt-2.5 text-[28px] sm:text-[36px] lg:text-[42px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
              Specialized care under one roof.
            </h2>

            <div
              role="group"
              aria-label="Filter services by category"
              className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 rounded-3xl border border-white/18 bg-[#123659]/45 p-2 backdrop-blur-xl shadow-[0_14px_34px_rgba(8,28,50,0.2)]"
            >
              {SERVICE_CATEGORIES.map((category) => {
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
              Showing {filteredServices.length}{" "}
              {filteredServices.length === 1 ? "service" : "services"}
              {activeCategory !== "All Services" ? ` in ${activeCategory}` : ""}
            </p>
          </div>

          {/* Section 3: Data-Driven Services Grid */}
          <div
            ref={gridRef}
            data-services-grid
            className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7"
          >
            {filteredServices.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                isExpanded={expandedId === service.id}
                onToggleExpand={handleToggleExpand}
              />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: WHY CHOOSE US */}
      <section
        id="why-choose-us"
        data-section-why
        aria-label="Why patients choose Suhaas Dental Care"
        className="relative w-full bg-gradient-to-b from-[#20456c] via-[#193a5d] to-[#346493] py-14 sm:py-18 lg:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(52%_48%_at_50%_50%,rgba(103,232,249,0.14),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[680px] text-center">
            <p
              data-why-header
              className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90"
            >
              THE SUHAAS DIFFERENCE
            </p>
            <h2
              data-why-header
              className="mt-3 text-[28px] sm:text-[38px] lg:text-[44px] font-semibold tracking-[-0.025em] leading-[1.12] text-white"
            >
              Why patients choose Suhaas Dental Care.
            </h2>
          </div>

          <div
            data-why-grid
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {WHY_CHOOSE_ITEMS.map((item) => (
              <div key={item.id} data-why-card className="h-full">
                <article className="group flex h-full flex-col rounded-3xl border border-white/20 bg-white/10 p-6 sm:p-7 backdrop-blur-lg shadow-[0_18px_44px_rgba(7,24,44,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/15 hover:shadow-[0_24px_54px_rgba(34,211,238,0.18)]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#113557]/75 text-cyan-100 shadow-[0_8px_20px_rgba(6,22,40,0.24)] transition-transform duration-300 group-hover:scale-105 group-hover:text-white">
                    <BenefitIcon name={item.icon} />
                  </span>

                  <h3 className="mt-5 text-[17.5px] font-semibold tracking-[-0.015em] text-white">
                    {item.title}
                  </h3>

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

          {/* Subtle Consultation CTA anchored neatly at section bottom */}
          <div className="mt-12 flex justify-center">
            <Link
              href="/book-appointment"
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-8 py-3.5 text-[14.5px] font-semibold tracking-[0.01em] text-[#103354] shadow-[0_16px_38px_rgba(6,22,40,0.28)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5 hover:shadow-[0_20px_44px_rgba(165,243,252,0.34)] active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/90"
            >
              <span>Book a Consultation</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#103354] opacity-75 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
