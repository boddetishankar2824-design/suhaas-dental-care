"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ToothHologram } from "./ToothHologram";
import { scrollToSection } from "./SmoothScroll";
import { DentalGridLayer } from "./DentalGridLayer";

gsap.registerPlugin(ScrollTrigger);

export function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = heroRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        // 1. Staggered initial entrance
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.from("[data-hero-eyebrow]", {
          y: 16,
          opacity: 0,
          duration: 0.7,
        })
          .from(
            "[data-hero-line]",
            {
              y: 26,
              opacity: 0,
              duration: 0.85,
              stagger: 0.14,
            },
            "-=0.45"
          )
          .from(
            "[data-hero-sub]",
            {
              y: 18,
              opacity: 0,
              duration: 0.75,
            },
            "-=0.5"
          )
          .from(
            "[data-tooth-stage]",
            {
              y: 28,
              scale: 0.94,
              opacity: 0,
              duration: 1.05,
            },
            "-=0.55"
          )
          .from(
            "[data-card-left]",
            {
              x: -26,
              y: 12,
              opacity: 0,
              duration: 0.8,
            },
            "-=0.6"
          )
          .from(
            "[data-card-right]",
            {
              x: 26,
              y: 12,
              opacity: 0,
              duration: 0.8,
            },
            "-=0.72"
          )
          .from(
            "[data-hero-bottom]",
            {
              y: 18,
              opacity: 0,
              duration: 0.75,
              stagger: 0.08,
            },
            "-=0.55"
          );

        // 2. Continuous tooth floating animation
        gsap.to("[data-tooth-float]", {
          y: -10,
          duration: 3.8,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        // 3. Phase-shifted outer holographic bounding cube float
        gsap.to("[data-holo-cube]", {
          y: 7,
          duration: 4.8,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        // 4. Holographic digital laser scanning sweep across the molar
        gsap.fromTo(
          "[data-scan-beam]",
          { y: -35, opacity: 0.55 },
          {
            y: 265,
            opacity: 0.95,
            duration: 3.4,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
          }
        );

        // 5. Floating feature cards independent gentle motion
        gsap.to("[data-card-left]", {
          y: -7,
          duration: 3.6,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: 0.4,
        });

        gsap.to("[data-card-right]", {
          y: 7,
          duration: 4.2,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: 0.9,
        });

        // 6. Circular scroll indicator continuous ring rotation + arrow bounce
        gsap.to("[data-scroll-ring]", {
          rotation: 360,
          transformOrigin: "50% 50%",
          duration: 18,
          ease: "none",
          repeat: -1,
        });

        gsap.to("[data-scroll-arrow]", {
          y: 3.5,
          duration: 1.5,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        // 7. Subtle ScrollTrigger depth scrub (non-pinning, never blocks scroll)
        gsap.to("[data-tooth-stage]", {
          yPercent: -6,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        // Sync Hero entrance reveal with preloader exit if still at top of page
        const onPreloaderExit = () => {
          if (window.scrollY < 140) {
            tl.restart();
          }
        };
        window.addEventListener("suhaas:preloader-exit", onPreloaderExit, {
          once: true,
        });

        // 8. Subtle pointer parallax on desktop devices
        const stage = root.querySelector<HTMLElement>("[data-tooth-stage]");
        let removePointer: (() => void) | undefined;
        if (stage && window.matchMedia("(pointer: fine)").matches) {
          const xTo = gsap.quickTo(stage, "x", { duration: 0.7, ease: "power2.out" });
          const yTo = gsap.quickTo(stage, "y", { duration: 0.7, ease: "power2.out" });

          const onPointerMove = (e: PointerEvent) => {
            const rect = root.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            xTo(nx * 14);
            yTo(ny * 10);
          };

          const onPointerLeave = () => {
            xTo(0);
            yTo(0);
          };

          root.addEventListener("pointermove", onPointerMove, { passive: true });
          root.addEventListener("pointerleave", onPointerLeave, { passive: true });

          removePointer = () => {
            root.removeEventListener("pointermove", onPointerMove);
            root.removeEventListener("pointerleave", onPointerLeave);
          };
        }

        return () => {
          window.removeEventListener("suhaas:preloader-exit", onPreloaderExit);
          removePointer?.();
        };
      }, root);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const handleScrollExplore = () => {
    scrollToSection("about");
  };

  return (
    <section
      id="home"
      ref={heroRef}
      aria-label="Suhaas Dental Care Hero"
      className="relative -mt-[70px] min-h-[100svh] w-full overflow-hidden hero-atmosphere pt-[86px] sm:pt-[94px] lg:pt-[98px] pb-6 sm:pb-8 flex flex-col justify-between"
    >
      {/* Subtle architectural glass light shafts & soft floor horizon mist */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <DentalGridLayer />
        {/* Right-side vertical architectural light panes matching reference */}
        <div className="hero-light-shaft absolute right-[13%] top-[10%] h-[78%] w-[10%] opacity-40 blur-2xl" />
        <div className="hero-light-shaft absolute right-[5%] top-[18%] h-[74%] w-[6%] opacity-30 blur-xl" />
        {/* Left soft cyan bloom */}
        <div className="absolute -left-24 top-[28%] h-[420px] w-[420px] rounded-full bg-cyan-200/20 blur-3xl" />
        {/* Bottom horizon surface reflection */}
        <div className="absolute inset-x-0 bottom-0 h-32 sm:h-40 bg-gradient-to-t from-[#9cc5e8]/65 via-[#a6cef0]/25 to-transparent" />
      </div>

      {/* Top Copy Stack */}
      <div className="relative z-20 mx-auto w-full max-w-[920px] px-5 sm:px-8 text-center">
        <p
          data-hero-eyebrow
          className="text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.22em] text-white/85"
        >
          PRECISION DENTISTRY • PERSONALIZED CARE
        </p>

        <h1 className="mt-2.5 sm:mt-3 text-[32px] sm:text-[46px] md:text-[52px] lg:text-[56px] xl:text-[62px] font-semibold tracking-[-0.025em] leading-[1.08] text-white drop-shadow-[0_4px_24px_rgba(17,56,94,0.18)]">
          <span data-hero-line className="block">
            Advanced care.
          </span>
          <span data-hero-line className="block">
            A naturally confident smile.
          </span>
        </h1>

        <p
          data-hero-sub
          className="mx-auto mt-2.5 sm:mt-3.5 max-w-[530px] text-[13.5px] sm:text-[15px] lg:text-[16px] font-normal leading-[1.55] text-white/88"
        >
          Modern dentistry designed around precision, comfort, and results that feel
          completely natural.
        </p>
      </div>

      {/* Center 3D Molar Stage + Floating Feature Cards */}
      <div className="relative z-10 mx-auto mt-2 sm:mt-4 lg:mt-1 w-full max-w-[1160px] px-5 sm:px-8 flex-1 flex flex-col items-center justify-center">
        <div className="relative w-full flex items-center justify-center">
          <ToothHologram />

          {/* Desktop / Tablet Left Floating Card: Precision */}
          <div
            data-card-left
            className="hidden md:flex items-center gap-3.5 absolute md:left-2 lg:left-[5%] xl:left-[9%] top-[44%] z-30 rounded-2xl bg-white/82 px-5 py-3.5 lg:px-6 lg:py-4 text-[#123354] border border-white/80 backdrop-blur-md shadow-[0_20px_44px_rgba(12,44,77,0.16)] transition-shadow duration-300 hover:shadow-[0_24px_52px_rgba(12,44,77,0.22)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#133554] text-white shadow-sm">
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
              <p className="text-[14.5px] lg:text-[15.5px] font-semibold leading-tight tracking-[-0.01em] text-[#11304f]">
                Precision
              </p>
              <p className="mt-0.5 text-[12px] lg:text-[12.5px] font-medium text-[#3c5978]">
                Digital Smile Planning
              </p>
            </div>
          </div>

          {/* Desktop / Tablet Right Floating Card: Comfort */}
          <div
            data-card-right
            className="hidden md:flex items-center gap-3.5 absolute md:right-2 lg:right-[5%] xl:right-[9%] top-[44%] z-30 rounded-2xl bg-[#4877a5]/68 px-5 py-3.5 lg:px-6 lg:py-4 text-white border border-white/25 backdrop-blur-md shadow-[0_20px_44px_rgba(10,36,64,0.2)] transition-shadow duration-300 hover:shadow-[0_24px_52px_rgba(10,36,64,0.28)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#23507d] shadow-sm">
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
              <p className="text-[14.5px] lg:text-[15.5px] font-semibold leading-tight tracking-[-0.01em] text-white">
                Comfort
              </p>
              <p className="mt-0.5 text-[12px] lg:text-[12.5px] font-normal text-white/85">
                Gentle, patient-first care
              </p>
            </div>
          </div>
        </div>

        {/* Mobile Floating Cards (clean responsive grid below tooth, zero overlap) */}
        <div className="mt-4 grid w-full max-w-[440px] grid-cols-1 sm:grid-cols-2 gap-3 md:hidden relative z-30">
          <div
            data-card-left
            className="flex items-center gap-3 rounded-2xl bg-white/85 px-4 py-3 text-[#123354] border border-white/80 backdrop-blur-md shadow-[0_14px_30px_rgba(12,44,77,0.14)]"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#133554] text-white">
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
            <div>
              <p className="text-[14px] font-semibold leading-tight">Precision</p>
              <p className="mt-0.5 text-[11.5px] font-medium text-[#3c5978]">
                Digital Smile Planning
              </p>
            </div>
          </div>

          <div
            data-card-right
            className="flex items-center gap-3 rounded-2xl bg-[#4877a5]/72 px-4 py-3 text-white border border-white/25 backdrop-blur-md shadow-[0_14px_30px_rgba(10,36,64,0.18)]"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#23507d]">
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
            <div>
              <p className="text-[14px] font-semibold leading-tight">Comfort</p>
              <p className="mt-0.5 text-[11.5px] font-normal text-white/85">
                Gentle, patient-first care
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA + Treatment Category + Circular Scroll Indicator */}
      <div className="relative z-30 mx-auto w-full max-w-[1380px] px-5 sm:px-8 lg:px-12 mt-4 md:-mt-20 lg:-mt-24">
        <div className="relative flex flex-col items-center justify-center">
          {/* Primary Consultation CTA */}
          <div data-hero-bottom>
            <Link
              id="consultation"
              href="/book-appointment"
              className="group relative inline-flex items-center justify-center gap-2.5 rounded-full bg-[#103354]/94 px-8 py-3.5 sm:px-9 sm:py-4 text-[14px] sm:text-[14.5px] font-medium tracking-[0.01em] text-white border border-white/20 shadow-[0_16px_38px_rgba(8,29,51,0.32),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md transition-all duration-300 hover:bg-[#15426b] hover:border-cyan-200/50 hover:-translate-y-0.5 hover:shadow-[0_20px_44px_rgba(34,211,238,0.28)] active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
            >
              <span>Book a Consultation</span>
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/85 opacity-0 -ml-1.5 transition-all duration-300 group-hover:opacity-100 group-hover:ml-0 shadow-[0_0_8px_#67e8f9]" />
            </Link>
          </div>

          {/* Treatment Category Subtitle */}
          <p
            data-hero-bottom
            className="mt-3.5 text-center text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.24em] text-white/80"
          >
            RESTORATIVE &nbsp;/&nbsp; COSMETIC &nbsp;/&nbsp; IMPLANTS
          </p>

          {/* Bottom-Right Circular Animated Scroll Indicator */}
          <button
            type="button"
            data-hero-bottom
            onClick={handleScrollExplore}
            aria-label="Scroll to explore"
            className="mt-5 sm:mt-0 sm:absolute sm:right-0 sm:bottom-0 group relative flex h-[76px] w-[76px] sm:h-[86px] sm:w-[86px] items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80 cursor-pointer"
          >
            <svg
              viewBox="0 0 100 100"
              className="h-full w-full text-white/85 transition-opacity duration-300 group-hover:text-white"
              aria-hidden="true"
            >
              <defs>
                <path
                  id="scrollCirclePath"
                  d="M 50, 50 m -37, 0 a 37,37 0 1,1 74,0 a 37,37 0 1,1 -74,0"
                />
              </defs>

              <g data-scroll-ring>
                <text
                  fill="currentColor"
                  fontSize="6.35"
                  fontWeight="500"
                  letterSpacing="1.75"
                  textLength="226"
                >
                  <textPath href="#scrollCirclePath" startOffset="0%">
                    SCROLL TO EXPLORE • SCROLL TO EXPLORE •
                  </textPath>
                </text>
              </g>
            </svg>

            {/* Inner glass ring + downward arrow */}
            <span className="absolute flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-sm transition-all duration-300 group-hover:border-cyan-200/60 group-hover:bg-white/20">
              <svg
                data-scroll-arrow
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 text-white"
                aria-hidden="true"
              >
                <path d="M12 5v13" />
                <path d="m7 13 5 5 5-5" />
              </svg>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
