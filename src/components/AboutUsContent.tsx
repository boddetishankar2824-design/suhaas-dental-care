"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { registerClipReveal, registerSafeReveal } from "@/lib/useSectionReveal";
import { scrollToSection } from "./SmoothScroll";
import { DentalGridLayer } from "./DentalGridLayer";

gsap.registerPlugin(ScrollTrigger);

const APPROACH_FEATURES = [
  {
    title: "Digital Smile Design",
    description:
      "Visualize facial proportions, tooth symmetry, and planned outcomes clearly before any treatment begins.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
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
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
        <path d="M12 3l6.5 2.8v5.6c0 4.5-2.8 8.2-6.5 9.6-3.7-1.4-6.5-5.1-6.5-9.6V5.8L12 3Z" />
        <path d="M9.2 12.2l1.9 1.9 3.8-4" />
      </svg>
    ),
  },
] as const;

export function AboutUsContent() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cleanups: Array<{ disconnect: () => void }> = [];
      const ctx = gsap.context(() => {
        cleanups.push(
          registerSafeReveal(root, "[data-about-reveal]", { y: 20, opacity: 0 }, 0.08),
          registerSafeReveal(root, "[data-story-card]", { y: 20, opacity: 0 }, 0.1),
          registerSafeReveal(root, "[data-approach-card]", { y: 18, opacity: 0 }, 0.09),
          registerSafeReveal(root, "[data-value-card]", { y: 22, opacity: 0 }, 0.1),
          registerClipReveal(root, "[data-about-clip]", 0.08)
        );

        gsap.to("[data-about-float]", {
          y: -7,
          duration: 3.8,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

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
      }, root);

      return () => {
        cleanups.forEach((c) => c.disconnect());
        ctx.revert();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      id="about"
      ref={rootRef}
      aria-label="About Suhaas Dental Care"
      className="relative w-full overflow-x-clip bg-gradient-to-b from-[#7fb3df] via-[#4a7aa8] to-[#325f8f] py-16 sm:py-20 lg:py-24 scroll-mt-[70px]"
    >
      {/* Ambient backdrop lights isolated inside their own overflow-hidden layer so CSS sticky stays unbroken */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <DentalGridLayer />
        <div className="hero-light-shaft absolute right-[8%] top-[6%] h-[42%] w-[11%] opacity-35 blur-2xl" />
        <div className="absolute -left-24 top-[14%] h-[360px] w-[360px] rounded-full bg-cyan-200/20 blur-3xl" />
        <div className="absolute right-[12%] top-[52%] h-[420px] w-[420px] rounded-full bg-cyan-300/14 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {/* Sticky Split-Scroll Layout: Block flow on mobile (so sticky spans full section), 46/54 grid on lg+ */}
        <div className="block lg:grid lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)] lg:items-start lg:gap-12 xl:gap-14">
          {/* LEFT COLUMN: Sticky Clinic Image (Mobile + Desktop; falls back to static on very short landscape viewports) */}
          <div className="sticky top-[74px] sm:top-[82px] lg:top-[94px] [@media(max-height:540px)]:static z-20 mb-8 lg:mb-0">
            <div data-about-reveal className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[36px] bg-[radial-gradient(circle_at_50%_45%,rgba(179,238,255,0.42),transparent_72%)] blur-2xl"
              />

              <div className="relative rounded-[26px] sm:rounded-[28px] border border-white/35 bg-[#3e6d9a]/75 lg:bg-white/14 p-2 sm:p-3 backdrop-blur-xl shadow-[0_24px_56px_rgba(10,36,64,0.34),inset_0_1px_0_rgba(255,255,255,0.3)]">
                <span aria-hidden="true" className="holo-node pointer-events-none absolute -top-1.5 -left-1.5 h-3.5 w-3.5 rounded-full" />
                <span aria-hidden="true" className="holo-node pointer-events-none absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full" />

                <div className="relative h-[200px] sm:h-[250px] md:h-[280px] lg:h-[min(640px,calc(100vh-132px))] w-full shrink-0 overflow-hidden rounded-[20px] sm:rounded-[22px]">
                  <Image
                    src="/images/about-clinic-suite.webp"
                    alt="Modern glass-walled dental treatment suite at Suhaas Dental Care"
                    width={1280}
                    height={720}
                    sizes="(max-width: 1023px) 100vw, 45vw"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c2642]/72 via-[#103354]/14 to-cyan-100/12"
                  />

                  <div
                    data-about-float
                    className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-auto z-20 inline-flex items-center gap-2.5 sm:gap-3 rounded-2xl bg-white/92 px-3.5 py-2.5 sm:px-4 sm:py-3 text-[#123354] border border-white/90 backdrop-blur-md shadow-[0_18px_40px_rgba(12,44,77,0.22)]"
                  >
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[#133554] text-white">
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
                        <path d="M3.5 8.5L6.5 11.5L12.5 5" />
                      </svg>
                    </span>
                    <div className="text-left">
                      <p className="text-[12.5px] sm:text-[13.5px] font-semibold leading-tight text-[#11304f]">
                        Dr. Sarika Adari, BDS, FAGE
                      </p>
                      <p className="mt-0.5 text-[11px] sm:text-[11.5px] font-medium text-[#3c5978]">
                        Advanced Cosmetic &amp; Implant Center
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Naturally Scrolling About Us Content */}
          <div className="relative z-10 flex flex-col gap-12 sm:gap-16 lg:gap-20">
            {/* Block 1: Clinic Introduction */}
            <div data-about-reveal className="text-center lg:text-left">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/85">
                ABOUT SUHAAS DENTAL CARE
              </p>

              <h2 className="mt-3.5 text-[32px] sm:text-[42px] lg:text-[48px] font-semibold tracking-[-0.025em] leading-[1.09] text-white drop-shadow-[0_4px_24px_rgba(17,56,94,0.18)]">
                Where advanced dentistry meets thoughtful care.
              </h2>

              <p className="mx-auto lg:mx-0 mt-5 max-w-[580px] text-[15px] sm:text-[16.5px] font-normal leading-[1.68] text-white/88">
                Led by <span className="font-semibold text-white">Dr. Sarika Adari, BDS, FAGE</span>{" "}
                at our Advanced Cosmetic &amp; Implant Center, Suhaas Dental Care unites modern
                digital diagnostics with an unhurried, patient-first experience.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
                <Link
                  href="/book-appointment"
                  className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#103354]/94 px-7 py-3.5 text-[14px] font-medium tracking-[0.01em] text-white border border-white/20 shadow-[0_14px_34px_rgba(8,29,51,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-md transition-all duration-300 hover:bg-[#15426b] hover:border-cyan-200/50 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(34,211,238,0.26)]"
                >
                  <span>Book a Consultation</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/90 opacity-0 -ml-1.5 transition-all duration-300 group-hover:opacity-100 group-hover:ml-0 shadow-[0_0_8px_#67e8f9]" />
                </Link>

                <a
                  href="#services"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection("services");
                  }}
                  className="inline-flex items-center justify-center rounded-full bg-white/14 px-6 py-3.5 text-[13.5px] font-medium text-white border border-white/28 backdrop-blur-md transition-all duration-300 hover:bg-white/22 hover:border-white/45 hover:-translate-y-0.5"
                >
                  Explore Treatments
                </a>
              </div>
            </div>

            <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-white/25 via-cyan-200/25 to-transparent" />

            {/* Block 2: Our Story + Mission & Vision */}
            <div className="space-y-7">
              <div data-about-reveal>
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-100/90">
                  OUR STORY
                </p>

                <h3 className="mt-3 text-[28px] sm:text-[34px] lg:text-[38px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
                  A commitment to better smiles.
                </h3>

                <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.7] text-white/86">
                  Suhaas Dental Care was shaped around a clear purpose: modern dentistry should
                  feel unhurried, reassuring, and remarkably clear. Instead of rushing visits or
                  relying on generic routines, we combine gentle clinical care with digital clarity
                  so every patient understands their options and feels confident at every step.
                </p>
              </div>

              <div data-about-reveal className="relative rounded-[24px] border border-white/28 bg-white/10 p-2 backdrop-blur-md shadow-[0_22px_50px_rgba(9,32,58,0.22)]">
                <div data-about-clip className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[18px]">
                  <Image
                    src="/images/about-story-consultation.webp"
                    alt="Dental specialist consulting calmly with a patient at Suhaas Dental Care"
                    width={1200}
                    height={800}
                    sizes="(max-width: 1023px) 100vw, 48vw"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f2f4f]/28 via-transparent to-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div data-story-card>
                  <div className="h-full rounded-2xl bg-white/88 p-5 sm:p-6 text-[#123354] border border-white/90 backdrop-blur-md shadow-[0_18px_40px_rgba(12,44,77,0.16)] transition-transform duration-300 hover:-translate-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#133554] text-cyan-100">
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                          <circle cx="10" cy="10" r="6.5" />
                          <circle cx="10" cy="10" r="2.2" />
                        </svg>
                      </span>
                      <h4 className="text-[15.5px] font-semibold tracking-[-0.01em] text-[#11304f]">
                        Our Mission
                      </h4>
                    </div>
                    <p className="mt-3 text-[13.5px] leading-[1.6] text-[#335170]">
                      To deliver precise, comfortable dental care through attentive listening,
                      thoughtful digital planning, and honest guidance tailored to each individual.
                    </p>
                  </div>
                </div>

                <div data-story-card>
                  <div className="h-full rounded-2xl bg-[#163a5c]/68 p-5 sm:p-6 text-white border border-white/22 backdrop-blur-md shadow-[0_18px_40px_rgba(8,29,51,0.24)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200/40">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/16 text-cyan-200 border border-white/20">
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                          <path d="M2.5 10s2.8-4.5 7.5-4.5 7.5 4.5 7.5 4.5-2.8 4.5-7.5 4.5S2.5 10 2.5 10Z" />
                          <circle cx="10" cy="10" r="2" />
                        </svg>
                      </span>
                      <h4 className="text-[15.5px] font-semibold tracking-[-0.01em] text-white">
                        Our Vision
                      </h4>
                    </div>
                    <p className="mt-3 text-[13.5px] leading-[1.6] text-white/84">
                      To cultivate a calm, modern dental experience where advanced clinical tools
                      support lasting oral health and natural, confident smiles.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-white/25 via-cyan-200/25 to-transparent" />

            {/* Block 3: Our Approach */}
            <div className="space-y-7">
              <div data-about-reveal>
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90">
                  OUR APPROACH
                </p>
                <h3 className="mt-3 text-[28px] sm:text-[34px] lg:text-[38px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
                  Modern technology. A gentle touch.
                </h3>
                <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.68] text-white/84">
                  Thoughtfully selected digital tools give you clear answers and conservative care—so
                  precision and comfort always move hand in hand.
                </p>
              </div>

              <div data-about-reveal className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 rounded-[30px] bg-[radial-gradient(circle_at_55%_45%,rgba(103,232,249,0.22),transparent_70%)] blur-2xl"
                />

                <div className="relative overflow-hidden rounded-[24px] border border-cyan-200/28 bg-[#0f2b48]/70 p-2 backdrop-blur-xl shadow-[0_24px_56px_rgba(5,19,36,0.38)]">
                  <div data-about-clip className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[18px]">
                    <Image
                      src="/images/about-tech-scanner.webp"
                      alt="Cordless 3D intraoral dental scanner with glowing cyan digital arch visualization"
                      width={1280}
                      height={720}
                      sizes="(max-width: 1023px) 100vw, 48vw"
                      className="h-full w-full object-cover"
                    />

                    <div
                      aria-hidden="true"
                      data-tech-scan
                      className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-cyan-300/22 to-transparent border-b border-cyan-200/45"
                    />

                    <div className="absolute bottom-3.5 left-3.5 sm:bottom-4 sm:left-4 inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-[#0c2742]/75 px-3.5 py-1.5 text-[11.5px] font-medium tracking-[0.04em] text-cyan-100 backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                      Digital Precision • Non-Invasive Diagnostics
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3.5">
                {APPROACH_FEATURES.map((feature) => (
                  <div key={feature.title} data-approach-card>
                    <div className="group relative rounded-2xl border border-white/18 bg-white/10 p-5 backdrop-blur-md shadow-[0_14px_34px_rgba(7,24,44,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-200/45 hover:bg-white/14 hover:shadow-[0_20px_44px_rgba(34,211,238,0.16)]">
                      <div className="flex items-start gap-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-200/30 bg-cyan-300/14 text-cyan-100 transition-colors duration-300 group-hover:bg-cyan-300/24 group-hover:text-white">
                          {feature.icon}
                        </span>
                        <div>
                          <h4 className="text-[16px] font-semibold tracking-[-0.01em] text-white">
                            {feature.title}
                          </h4>
                          <p className="mt-1.5 text-[13.5px] sm:text-[14px] leading-[1.6] text-white/82">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-white/25 via-cyan-200/25 to-transparent" />

            {/* Block 4: Our Values */}
            <div className="space-y-6">
              <div data-about-reveal>
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90">
                  OUR VALUES
                </p>
                <h3 className="mt-3 text-[28px] sm:text-[34px] lg:text-[38px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
                  Care. Comfort. Confidence.
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
                {VALUE_CARDS.map((card) => (
                  <div key={card.title} data-value-card className="h-full">
                    <article className="group relative flex h-full flex-col lg:flex-row lg:items-start lg:gap-5 rounded-3xl border border-white/22 bg-white/12 p-6 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200/50 hover:bg-white/16 hover:shadow-[0_24px_54px_rgba(34,211,238,0.18)]">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/70 text-cyan-100 shadow-[0_8px_20px_rgba(8,29,51,0.24)] transition-transform duration-300 group-hover:scale-105 group-hover:text-white">
                        {card.icon}
                      </span>

                      <div className="mt-4 lg:mt-0">
                        <h4 className="text-[17.5px] font-semibold tracking-[-0.015em] text-white">
                          {card.title}
                        </h4>
                        <p className="mt-2 text-[14px] leading-[1.62] text-white/82">
                          {card.description}
                        </p>
                      </div>
                    </article>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
