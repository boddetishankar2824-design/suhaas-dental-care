"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const APPROACH_FEATURES = [
  {
    title: "Digital Smile Design",
    description:
      "Visualize facial proportions, tooth symmetry, and planned outcomes clearly before any treatment begins.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M4 8V6a2 2 0 0 1 2-2h2" />
        <path d="M16 4h2a2 2 0 0 1 2 2v2" />
        <path d="M4 16v2a2 2 0 0 0 2 2h2" />
        <path d="M16 20h2a2 2 0 0 0 2-2v-2" />
        <path d="M8.5 13.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2" />
        <circle cx="9.5" cy="9.5" r="0.8" fill="currentColor" />
        <circle cx="14.5" cy="9.5" r="0.8" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: "3D Imaging",
    description:
      "High-resolution intraoral scanning and three-dimensional diagnostics for accurate, minimally invasive planning.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
        <path d="M12 12 20 7.5" />
        <path d="M12 12v9" />
        <path d="M12 12 4 7.5" />
      </svg>
    ),
  },
  {
    title: "Patient Comfort",
    description:
      "Calm clinical pacing, ergonomic comfort, and gentle techniques designed to help you feel completely at ease.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M12 20.5s-7-4.4-7-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7 3.3c0 5.8-7 10.2-7 10.2Z" />
      </svg>
    ),
  },
] as const;

const VALUE_CARDS = [
  {
    title: "Patient-Centred Care",
    description:
      "Every appointment starts by listening closely to your comfort preferences, questions, and long-term goals.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 19.5c.8-3.3 3.5-5 7-5s6.2 1.7 7 5" />
      </svg>
    ),
  },
  {
    title: "Transparent Treatment",
    description:
      "Clear visual explanations and straightforward treatment options so you always feel informed and unhurried.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M9 11l3 3L20 6" />
        <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
      </svg>
    ),
  },
  {
    title: "Long-Lasting Results",
    description:
      "Precision restorative and aesthetic planning focused on enamel preservation, natural function, and enduring balance.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M12 3l6.5 2.8v5.6c0 4.5-2.8 8.2-6.5 9.6-3.7-1.4-6.5-5.1-6.5-9.6V5.8L12 3Z" />
        <path d="M9.2 12.2l1.9 1.9 3.8-4" />
      </svg>
    ),
  },
] as const;

export function AboutUsContent() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    const observers: IntersectionObserver[] = [];

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Hero entrance timeline
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl
        .from("[data-about-eyebrow]", {
          y: 16,
          opacity: 0,
          duration: 0.65,
          clearProps: "transform,opacity",
        })
        .from(
          "[data-about-title]",
          { y: 24, opacity: 0, duration: 0.85, clearProps: "transform,opacity" },
          "-=0.4"
        )
        .from(
          "[data-about-intro]",
          { y: 18, opacity: 0, duration: 0.75, clearProps: "transform,opacity" },
          "-=0.5"
        )
        .from(
          "[data-about-actions]",
          { y: 14, opacity: 0, duration: 0.7, clearProps: "transform,opacity" },
          "-=0.45"
        )
        .from(
          "[data-about-hero-media]",
          {
            y: 24,
            scale: 0.97,
            opacity: 0,
            duration: 0.9,
            clearProps: "transform,opacity",
          },
          "-=0.75"
        );

      // Subtle continuous floating badge on Hero visual
      gsap.to("[data-about-float]", {
        y: -7,
        duration: 3.8,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });

      // Subtle continuous laser scan sweep on Approach visual
      gsap.fromTo(
        "[data-tech-scan]",
        { yPercent: -15, opacity: 0.25 },
        {
          yPercent: 520,
          opacity: 0.85,
          duration: 3.8,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }
      );

      // Helper for scroll-triggered reveals that never get stuck at opacity: 0
      const revealGroup = (
        selector: string,
        triggerSelector: string,
        fromVars: gsap.TweenVars,
        stagger = 0
      ) => {
        const targets = gsap.utils.toArray<HTMLElement>(selector, root);
        const triggerEl = root.querySelector<HTMLElement>(triggerSelector) ?? targets[0];
        if (!targets.length || !triggerEl) return;

        // If already visible or above current scroll position, keep visible immediately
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

        // IntersectionObserver fallback ensures Lenis/fast-scroll never skips reveal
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

      revealGroup("[data-story-media]", "[data-section-story]", {
        y: 24,
        scale: 0.98,
        opacity: 0,
      });
      revealGroup(
        "[data-story-copy]",
        "[data-section-story]",
        { y: 20, opacity: 0 },
        0.09
      );
      revealGroup(
        "[data-story-card]",
        "[data-story-cards]",
        { y: 22, opacity: 0 },
        0.12
      );

      revealGroup(
        "[data-approach-header]",
        "[data-section-approach]",
        { y: 20, opacity: 0 },
        0.08
      );
      revealGroup("[data-approach-visual]", "[data-section-approach]", {
        y: 24,
        scale: 0.98,
        opacity: 0,
      });
      revealGroup(
        "[data-approach-card]",
        "[data-approach-cards]",
        { x: 20, opacity: 0 },
        0.11
      );

      revealGroup(
        "[data-values-header]",
        "[data-section-values]",
        { y: 18, opacity: 0 },
        0.08
      );
      revealGroup(
        "[data-value-card]",
        "[data-values-grid]",
        { y: 24, opacity: 0 },
        0.12
      );

      revealGroup("[data-closing-cta]", "[data-section-cta]", {
        y: 24,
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
      {/* SECTION 1: HERO */}
      <section
        aria-label="About Suhaas Dental Care Hero"
        className="relative -mt-[70px] w-full overflow-hidden hero-atmosphere pt-[104px] sm:pt-[118px] lg:pt-[126px] pb-14 sm:pb-18 lg:pb-20"
      >
        {/* Atmospheric light shafts & ambient cyan depth */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="hero-light-shaft absolute right-[10%] top-[8%] h-[80%] w-[11%] opacity-40 blur-2xl" />
          <div className="hero-light-shaft absolute right-[3%] top-[18%] h-[70%] w-[6%] opacity-28 blur-xl" />
          <div className="absolute -left-24 top-[24%] h-[380px] w-[380px] rounded-full bg-cyan-200/20 blur-3xl" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#6ea2d1]/50 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 text-center lg:text-left">
              <p
                data-about-eyebrow
                className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/85"
              >
                ABOUT SUHAAS DENTAL CARE
              </p>

              <h1
                data-about-title
                className="mt-3.5 text-[34px] sm:text-[46px] lg:text-[52px] xl:text-[58px] font-semibold tracking-[-0.025em] leading-[1.09] text-white drop-shadow-[0_4px_24px_rgba(17,56,94,0.18)]"
              >
                Where advanced dentistry meets thoughtful care.
              </h1>

              <p
                data-about-intro
                className="mx-auto lg:mx-0 mt-5 max-w-[540px] text-[15px] sm:text-[16.5px] font-normal leading-[1.65] text-white/88"
              >
                At Suhaas Dental Care, we bring together modern digital diagnostics and an
                unhurried, patient-first experience—delivering dental care that feels calm,
                transparent, and naturally confident.
              </p>

              <div
                data-about-actions
                className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5"
              >
                <Link
                  href="/book-appointment"
                  className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#103354]/94 px-7 py-3.5 text-[14px] font-medium tracking-[0.01em] text-white border border-white/20 shadow-[0_14px_34px_rgba(8,29,51,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md transition-all duration-300 hover:bg-[#15426b] hover:border-cyan-200/50 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(34,211,238,0.26)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
                >
                  <span>Book a Consultation</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/90 opacity-0 -ml-1.5 transition-all duration-300 group-hover:opacity-100 group-hover:ml-0 shadow-[0_0_8px_#67e8f9]" />
                </Link>

                <a
                  href="#our-approach"
                  onClick={(e) => handleAnchorScroll(e, "our-approach")}
                  className="inline-flex items-center justify-center rounded-full bg-white/14 px-6 py-3.5 text-[13.5px] font-medium text-white border border-white/28 backdrop-blur-md transition-all duration-300 hover:bg-white/22 hover:border-white/45 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
                >
                  Explore Our Approach
                </a>
              </div>
            </div>

            {/* Right Clinic Image Column */}
            <div data-about-hero-media className="lg:col-span-6 relative">
              {/* Soft cyan radial halo behind suite */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[36px] bg-[radial-gradient(circle_at_50%_45%,rgba(179,238,255,0.45),transparent_72%)] blur-2xl"
              />

              <div className="relative rounded-[28px] border border-white/35 bg-white/14 p-2 sm:p-2.5 backdrop-blur-xl shadow-[0_28px_64px_rgba(10,36,64,0.26),inset_0_1px_0_rgba(255,255,255,0.3)]">
                <span
                  aria-hidden="true"
                  className="holo-node pointer-events-none absolute -top-1.5 -left-1.5 h-3.5 w-3.5 rounded-full"
                />
                <span
                  aria-hidden="true"
                  className="holo-node pointer-events-none absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full"
                />

                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px]">
                  <Image
                    src="/images/about-clinic-suite.webp"
                    alt="Modern glass-walled dental treatment suite at Suhaas Dental Care"
                    width={1280}
                    height={720}
                    preload={true}
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#103354]/22 via-transparent to-cyan-100/12"
                  />
                </div>
              </div>

              {/* Floating frosted badge mirroring Home hero card language */}
              <div
                data-about-float
                className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-6 z-20 inline-flex items-center gap-3 rounded-2xl bg-white/86 px-4 py-3 text-[#123354] border border-white/85 backdrop-blur-md shadow-[0_18px_40px_rgba(12,44,77,0.18)]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#133554] text-white">
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  >
                    <path d="M3.5 8.5L6.5 11.5L12.5 5" />
                  </svg>
                </span>
                <div className="text-left">
                  <p className="text-[13.5px] font-semibold leading-tight text-[#11304f]">
                    Precision Studio
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-medium text-[#3c5978]">
                    Calm, hygienic clinical environment
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: OUR STORY */}
      <section
        id="our-story"
        data-section-story
        aria-label="Our Story"
        className="relative w-full bg-gradient-to-b from-[#6ea2d1] via-[#5180ae] to-[#396592] py-14 sm:py-18 lg:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(48%_45%_at_18%_45%,rgba(143,225,255,0.16),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Image Column */}
            <div data-story-media className="lg:col-span-6">
              <div className="relative rounded-[28px] border border-white/28 bg-white/10 p-2 sm:p-2.5 backdrop-blur-md shadow-[0_26px_60px_rgba(9,32,58,0.24)]">
                <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[22px]">
                  <Image
                    src="/images/about-story-consultation.webp"
                    alt="Dental specialist consulting calmly with a patient at Suhaas Dental Care"
                    width={1200}
                    height={800}
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f2f4f]/25 via-transparent to-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Narrative + Mission / Vision Column */}
            <div className="lg:col-span-6">
              <p
                data-story-copy
                className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-100/90"
              >
                OUR STORY
              </p>

              <h2
                data-story-copy
                className="mt-3 text-[30px] sm:text-[38px] lg:text-[42px] font-semibold tracking-[-0.025em] leading-[1.12] text-white"
              >
                A commitment to better smiles.
              </h2>

              <p
                data-story-copy
                className="mt-4 text-[15px] sm:text-[16px] leading-[1.7] text-white/86"
              >
                Suhaas Dental Care was shaped around a clear purpose: modern dentistry should
                feel unhurried, reassuring, and remarkably clear. Instead of rushing visits or
                relying on generic routines, we combine gentle clinical care with digital clarity
                so every patient understands their options and feels confident at every step.
              </p>

              {/* Mission & Vision Cards */}
              <div
                data-story-cards
                className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div data-story-card>
                  <div className="h-full rounded-2xl bg-white/86 p-5 sm:p-6 text-[#123354] border border-white/85 backdrop-blur-md shadow-[0_18px_40px_rgba(12,44,77,0.16)] transition-transform duration-300 hover:-translate-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#133554] text-cyan-100">
                        <svg
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                          aria-hidden="true"
                        >
                          <circle cx="10" cy="10" r="6.5" />
                          <circle cx="10" cy="10" r="2.2" />
                        </svg>
                      </span>
                      <h3 className="text-[15.5px] font-semibold tracking-[-0.01em] text-[#11304f]">
                        Our Mission
                      </h3>
                    </div>
                    <p className="mt-3 text-[13.5px] leading-[1.6] text-[#335170]">
                      To deliver precise, comfortable dental care through attentive listening,
                      thoughtful digital planning, and honest guidance tailored to each individual.
                    </p>
                  </div>
                </div>

                <div data-story-card>
                  <div className="h-full rounded-2xl bg-[#163a5c]/62 p-5 sm:p-6 text-white border border-white/22 backdrop-blur-md shadow-[0_18px_40px_rgba(8,29,51,0.24)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200/40">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/16 text-cyan-200 border border-white/20">
                        <svg
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                          aria-hidden="true"
                        >
                          <path d="M2.5 10s2.8-4.5 7.5-4.5 7.5 4.5 7.5 4.5-2.8 4.5-7.5 4.5S2.5 10 2.5 10Z" />
                          <circle cx="10" cy="10" r="2" />
                        </svg>
                      </span>
                      <h3 className="text-[15.5px] font-semibold tracking-[-0.01em] text-white">
                        Our Vision
                      </h3>
                    </div>
                    <p className="mt-3 text-[13.5px] leading-[1.6] text-white/84">
                      To cultivate a calm, modern dental experience where advanced clinical tools
                      support lasting oral health and natural, confident smiles.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: OUR APPROACH */}
      <section
        id="our-approach"
        data-section-approach
        aria-label="Our Approach"
        className="relative w-full bg-gradient-to-b from-[#396592] via-[#224972] to-[#173759] py-14 sm:py-18 lg:py-22"
      >
        {/* Atmospheric cyan technology glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_35%_55%,rgba(94,218,255,0.16),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[680px] text-center">
            <p
              data-approach-header
              className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90"
            >
              OUR APPROACH
            </p>
            <h2
              data-approach-header
              className="mt-3 text-[30px] sm:text-[40px] lg:text-[46px] font-semibold tracking-[-0.025em] leading-[1.1] text-white"
            >
              Modern technology. A gentle touch.
            </h2>
            <p
              data-approach-header
              className="mt-4 text-[15px] sm:text-[16px] leading-[1.65] text-white/82"
            >
              Thoughtfully selected digital tools give you clear answers and conservative care—so
              precision and comfort always move hand in hand.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Premium Tech Showcase Image */}
            <div data-approach-visual className="lg:col-span-7 relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-[34px] bg-[radial-gradient(circle_at_55%_45%,rgba(103,232,249,0.26),transparent_70%)] blur-2xl"
              />

              <div className="relative overflow-hidden rounded-[28px] border border-cyan-200/28 bg-[#0f2b48]/70 p-2 sm:p-2.5 backdrop-blur-xl shadow-[0_28px_70px_rgba(5,19,36,0.42)]">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[22px]">
                  <Image
                    src="/images/about-tech-scanner.webp"
                    alt="Cordless 3D intraoral dental scanner with glowing cyan digital arch visualization"
                    width={1280}
                    height={720}
                    sizes="(max-width: 1024px) 100vw, 56vw"
                    className="h-full w-full object-cover"
                  />

                  {/* Subtle animated holographic scan sweep */}
                  <div
                    aria-hidden="true"
                    data-tech-scan
                    className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-cyan-300/22 to-transparent border-b border-cyan-200/45"
                  />

                  <div className="absolute bottom-3.5 left-3.5 sm:bottom-5 sm:left-5 inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-[#0c2742]/75 px-3.5 py-1.5 text-[11.5px] font-medium tracking-[0.04em] text-cyan-100 backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                    Digital Precision • Non-Invasive Diagnostics
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Technology & Comfort Feature Cards */}
            <div
              data-approach-cards
              className="lg:col-span-5 flex flex-col gap-4"
            >
              {APPROACH_FEATURES.map((feature) => (
                <div key={feature.title} data-approach-card>
                  <div className="group relative rounded-2xl border border-white/18 bg-white/10 p-5 sm:p-6 backdrop-blur-md shadow-[0_14px_34px_rgba(7,24,44,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200/45 hover:bg-white/14 hover:shadow-[0_20px_44px_rgba(34,211,238,0.16)]">
                    <div className="flex items-start gap-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-200/30 bg-cyan-300/14 text-cyan-100 transition-colors duration-300 group-hover:bg-cyan-300/24 group-hover:text-white">
                        {feature.icon}
                      </span>
                      <div>
                        <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-white">
                          {feature.title}
                        </h3>
                        <p className="mt-1.5 text-[13.5px] sm:text-[14px] leading-[1.6] text-white/80">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: OUR VALUES */}
      <section
        id="our-values"
        data-section-values
        aria-label="Our Values"
        className="relative w-full bg-gradient-to-b from-[#173759] via-[#2b5885] to-[#4778a8] py-14 sm:py-18 lg:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_50%,rgba(143,225,255,0.14),transparent_74%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[640px] text-center">
            <p
              data-values-header
              className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90"
            >
              OUR VALUES
            </p>
            <h2
              data-values-header
              className="mt-3 text-[30px] sm:text-[40px] lg:text-[46px] font-semibold tracking-[-0.025em] leading-[1.1] text-white"
            >
              Care. Comfort. Confidence.
            </h2>
          </div>

          <div
            data-values-grid
            className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3"
          >
            {VALUE_CARDS.map((card) => (
              <div key={card.title} data-value-card className="h-full">
                <article className="group relative flex h-full flex-col rounded-3xl border border-white/22 bg-white/12 p-7 sm:p-8 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/16 hover:shadow-[0_26px_58px_rgba(34,211,238,0.18)]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/70 text-cyan-100 shadow-[0_8px_20px_rgba(8,29,51,0.24)] transition-transform duration-300 group-hover:scale-105 group-hover:text-white">
                    {card.icon}
                  </span>

                  <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.015em] text-white">
                    {card.title}
                  </h3>

                  <p className="mt-3 text-[14.5px] leading-[1.65] text-white/82">
                    {card.description}
                  </p>

                  <div
                    aria-hidden="true"
                    className="mt-auto pt-6"
                  >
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
        id="about-consultation"
        data-section-cta
        aria-label="Book a Consultation"
        className="relative w-full bg-gradient-to-b from-[#4778a8] to-[#5a8ab8] pt-4 pb-16 sm:pb-20 lg:pb-24"
      >
        <div className="relative z-10 mx-auto max-w-[1140px] px-5 sm:px-8 lg:px-12">
          <div
            data-closing-cta
            className="relative overflow-hidden rounded-[32px] border border-white/25 bg-[#113557]/78 px-6 py-12 sm:px-12 sm:py-16 text-center backdrop-blur-xl shadow-[0_30px_70px_rgba(8,28,50,0.34),inset_0_1px_0_rgba(255,255,255,0.2)]"
          >
            {/* Soft radial cyan highlight inside CTA card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-[240px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/20 blur-3xl"
            />

            <p className="relative text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90">
              SUHAAS DENTAL CARE
            </p>

            <h2 className="relative mt-3 text-[28px] sm:text-[38px] lg:text-[44px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
              Your smile deserves thoughtful care.
            </h2>

            <p className="relative mx-auto mt-4 max-w-[520px] text-[14.5px] sm:text-[16px] leading-[1.65] text-white/82">
              Schedule a consultation with our team to experience calm, precision-guided
              dentistry tailored around your comfort.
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
