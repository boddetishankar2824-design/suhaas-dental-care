"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CLINIC_INFO, WHATSAPP_TOPICS } from "@/data/contact";

gsap.registerPlugin(ScrollTrigger);

function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.76 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.82 2.02.89 2.17.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.45.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
    </svg>
  );
}

export function ContactContent() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>(WHATSAPP_TOPICS[0]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    const observers: IntersectionObserver[] = [];

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl
        .from("[data-contact-eyebrow]", {
          y: 16,
          opacity: 0,
          duration: 0.65,
          clearProps: "transform,opacity",
        })
        .from(
          "[data-contact-title]",
          { y: 24, opacity: 0, duration: 0.85, clearProps: "transform,opacity" },
          "-=0.4"
        )
        .from(
          "[data-contact-sub]",
          { y: 18, opacity: 0, duration: 0.75, clearProps: "transform,opacity" },
          "-=0.5"
        )
        .from(
          "[data-contact-actions]",
          { y: 14, opacity: 0, duration: 0.7, clearProps: "transform,opacity" },
          "-=0.45"
        )
        .from(
          "[data-contact-hero-media]",
          {
            y: 24,
            scale: 0.97,
            opacity: 0,
            duration: 0.9,
            clearProps: "transform,opacity",
          },
          "-=0.75"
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

      revealGroup(
        "[data-contact-info-header]",
        "[data-section-info]",
        { y: 18, opacity: 0 },
        0.08
      );
      revealGroup(
        "[data-contact-info-card]",
        "[data-contact-info-grid]",
        { y: 22, opacity: 0 },
        0.1
      );
      revealGroup("[data-map-panel]", "[data-section-map-whatsapp]", {
        y: 24,
        opacity: 0,
      });
      revealGroup("[data-whatsapp-panel]", "[data-section-map-whatsapp]", {
        y: 24,
        opacity: 0,
      });
      revealGroup("[data-contact-final-cta]", "[data-section-final-cta]", {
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

  return (
    <div ref={rootRef} className="relative w-full overflow-hidden">
      {/* SECTION 1: HERO */}
      <section
        aria-label="Contact Suhaas Dental Care Hero"
        className="relative -mt-[70px] w-full overflow-hidden bg-[linear-gradient(180deg,#1d456f_0%,#346698_52%,#4c82b5_100%)] pt-[104px] sm:pt-[118px] lg:pt-[126px] pb-14 sm:pb-18 lg:pb-20"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="hero-light-shaft absolute right-[10%] top-[8%] h-[78%] w-[10%] opacity-35 blur-2xl" />
          <div className="absolute right-[6%] top-[14%] h-[380px] w-[460px] rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="absolute -left-24 bottom-[10%] h-[320px] w-[320px] rounded-full bg-sky-300/18 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy */}
            <div className="lg:col-span-6 text-center lg:text-left">
              <div
                data-contact-eyebrow
                className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/12 px-3.5 py-1.5 backdrop-blur-md"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-cyan-100">
                  CONTACT SUHAAS DENTAL CARE
                </span>
              </div>

              <h1
                data-contact-title
                className="mt-4 text-[34px] sm:text-[46px] lg:text-[52px] xl:text-[58px] font-semibold tracking-[-0.025em] leading-[1.09] text-white drop-shadow-[0_4px_24px_rgba(8,24,44,0.26)]"
              >
                Let&apos;s make your next smile happen.
              </h1>

              <p
                data-contact-sub
                className="mx-auto lg:mx-0 mt-4 max-w-[540px] text-[15px] sm:text-[16.5px] font-normal leading-[1.65] text-white/88"
              >
                Reach out to {CLINIC_INFO.name} in Dondaparthy, Visakhapatnam on WhatsApp or by
                phone to book your consultation with {CLINIC_INFO.doctor}.
              </p>

              <div
                data-contact-actions
                className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5"
              >
                <a
                  href={CLINIC_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold tracking-[0.01em] text-[#103354] shadow-[0_14px_34px_rgba(6,22,40,0.3)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5 hover:shadow-[0_18px_42px_rgba(165,243,252,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
                >
                  <WhatsAppIcon className="h-4.5 w-4.5 text-[#128C7E]" />
                  <span>Book an Appointment</span>
                </a>

                <a
                  href={CLINIC_INFO.phoneHref}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/28 bg-white/14 px-6 py-3.5 text-[13.5px] font-medium text-white backdrop-blur-md transition-all duration-300 hover:border-cyan-200/50 hover:bg-white/22 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 text-cyan-200"
                    aria-hidden="true"
                  >
                    <path d="M3.8 4.2A1.7 1.7 0 0 1 5.5 2.5h2.2c.7 0 1.3.5 1.5 1.2l.6 2.5c.1.6-.1 1.2-.6 1.5l-1.3.9a11.3 11.3 0 0 0 4.5 4.5l.9-1.3c.3-.5.9-.7 1.5-.6l2.5.6c.7.2 1.2.8 1.2 1.5v2.2a1.7 1.7 0 0 1-1.7 1.7C9.6 17.5 2.5 10.4 2.5 4.2Z" />
                  </svg>
                  <span>Call {CLINIC_INFO.phoneDisplay}</span>
                </a>
              </div>
            </div>

            {/* Right Clinic Visual */}
            <div data-contact-hero-media className="lg:col-span-6 relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[36px] bg-[radial-gradient(circle_at_50%_45%,rgba(165,243,252,0.34),transparent_72%)] blur-2xl"
              />

              <div className="relative overflow-hidden rounded-[28px] border border-cyan-200/30 bg-[#0f2c49]/65 p-2 sm:p-2.5 backdrop-blur-xl shadow-[0_28px_68px_rgba(6,22,40,0.38)]">
                <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[22px]">
                  <Image
                    src="/images/about-story-consultation.webp"
                    alt="Warm dental consultation inside Suhaas Dental Care"
                    width={1200}
                    height={800}
                    preload={true}
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d2945]/75 via-transparent to-cyan-100/10"
                  />

                  <div className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/22 bg-[#0d2945]/74 px-4 py-3 backdrop-blur-md">
                    <div>
                      <p className="text-[13px] font-semibold text-white">
                        {CLINIC_INFO.doctor}
                      </p>
                      <p className="text-[11.5px] text-cyan-100/85">
                        {CLINIC_INFO.specialization}
                      </p>
                    </div>
                    <span className="rounded-full border border-cyan-200/35 bg-cyan-300/15 px-3 py-1 text-[11px] font-medium text-cyan-100">
                      Mon – Sat
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: CONTACT INFORMATION CARDS */}
      <section
        id="contact-details"
        data-section-info
        aria-label="Clinic Contact Information"
        className="relative w-full bg-gradient-to-b from-[#4c82b5] via-[#346492] to-[#1d4268] py-14 sm:py-18 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_20%,rgba(143,225,255,0.16),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[660px] text-center">
            <p
              data-contact-info-header
              className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-100/90"
            >
              CLINIC DETAILS
            </p>
            <h2
              data-contact-info-header
              className="mt-2.5 text-[28px] sm:text-[36px] lg:text-[42px] font-semibold tracking-[-0.025em] leading-[1.12] text-white"
            >
              Visit or reach us directly.
            </h2>
          </div>

          <div
            data-contact-info-grid
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {/* Card 1: Phone Number */}
            <div data-contact-info-card className="h-full">
              <article className="group flex h-full flex-col rounded-3xl border border-white/22 bg-white/12 p-6 sm:p-7 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/16">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/75 text-cyan-100">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
                  </svg>
                </span>
                <h3 className="mt-5 text-[16px] font-semibold text-white">Phone Number</h3>
                <a
                  href={CLINIC_INFO.phoneHref}
                  className="mt-2.5 inline-block text-[19px] font-semibold tracking-[-0.01em] text-cyan-100 underline-offset-4 hover:text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 rounded"
                >
                  {CLINIC_INFO.phoneDisplay}
                </a>
                <p className="mt-2 text-[13.5px] leading-[1.6] text-white/78">
                  Tap to call our reception desk during clinic hours for appointments or guidance.
                </p>
              </article>
            </div>

            {/* Card 2: Clinic Address */}
            <div data-contact-info-card className="h-full">
              <article className="group flex h-full flex-col rounded-3xl border border-white/22 bg-white/12 p-6 sm:p-7 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/16">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/75 text-cyan-100">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11Z" />
                    <circle cx="12" cy="10" r="2.2" />
                  </svg>
                </span>
                <h3 className="mt-5 text-[16px] font-semibold text-white">Clinic Address</h3>
                <address className="mt-2.5 not-italic text-[14px] leading-[1.65] text-white/85">
                  {CLINIC_INFO.addressLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
              </article>
            </div>

            {/* Card 3: Opening Hours */}
            <div data-contact-info-card className="h-full">
              <article className="group flex h-full flex-col rounded-3xl border border-white/22 bg-white/12 p-6 sm:p-7 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/16">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/75 text-cyan-100">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M12 7.5V12l3 2" />
                  </svg>
                </span>
                <h3 className="mt-5 text-[16px] font-semibold text-white">Opening Hours</h3>
                <div className="mt-2.5 space-y-1.5 text-[14px] leading-[1.6] text-white/85">
                  <p className="font-medium text-cyan-100">{CLINIC_INFO.hours.days}</p>
                  <p>{CLINIC_INFO.hours.morning}</p>
                  <p>{CLINIC_INFO.hours.evening}</p>
                  <p className="pt-1 text-white/70">{CLINIC_INFO.hours.closed}</p>
                </div>
              </article>
            </div>

            {/* Card 4: Doctor Information */}
            <div data-contact-info-card className="h-full">
              <article className="group flex h-full flex-col rounded-3xl border border-white/22 bg-white/12 p-6 sm:p-7 backdrop-blur-lg shadow-[0_20px_48px_rgba(9,32,58,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 hover:-translate-y-1.5 hover:border-cyan-200/50 hover:bg-white/16">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#12375a]/75 text-cyan-100">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 19.5c.8-3.3 3.5-5 7-5s6.2 1.7 7 5" />
                  </svg>
                </span>
                <h3 className="mt-5 text-[16px] font-semibold text-white">Doctor</h3>
                <p className="mt-2.5 text-[15px] font-semibold text-cyan-100">
                  {CLINIC_INFO.doctor}
                </p>
                <p className="mt-1 text-[13.5px] text-white/85">
                  {CLINIC_INFO.specialization}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {CLINIC_INFO.treatments.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-white/20 bg-[#103354]/55 px-2.5 py-0.5 text-[11px] font-medium text-cyan-100/90"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 & 4: GOOGLE MAPS INTEGRATION + WHATSAPP DIRECT BOOKING */}
      <section
        id="location-and-whatsapp"
        data-section-map-whatsapp
        aria-label="Clinic Location Map and WhatsApp Consultation"
        className="relative w-full bg-gradient-to-b from-[#1d4268] via-[#193a5d] to-[#2e5d8b] py-14 sm:py-18 lg:py-22"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_30%_50%,rgba(103,232,249,0.14),transparent_72%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
            {/* Google Maps Glassmorphism Container (7 cols) */}
            <div data-map-panel className="lg:col-span-7 flex flex-col">
              <div className="relative flex flex-1 flex-col overflow-hidden rounded-[28px] border border-cyan-200/32 bg-[#0e2a46]/70 p-2.5 sm:p-3 backdrop-blur-xl shadow-[0_28px_68px_rgba(5,18,34,0.42),0_0_40px_rgba(103,232,249,0.12)]">
                <div className="relative flex-1 min-h-[340px] sm:min-h-[420px] w-full overflow-hidden rounded-[22px] border border-white/14 bg-[#103252]">
                  <iframe
                    title="Suhaas Dental Care Google Map Location"
                    src={CLINIC_INFO.mapsEmbedUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                    className="h-full min-h-[340px] sm:min-h-[420px] w-full border-0"
                  />
                </div>

                {/* Map Footer Bar with Address & Get Directions */}
                <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-white/14 bg-[#113355]/75 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-left">
                    <p className="text-[13.5px] font-semibold text-white">
                      {CLINIC_INFO.name}
                    </p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-white/78">
                      {CLINIC_INFO.fullAddress}
                    </p>
                  </div>

                  <a
                    href={CLINIC_INFO.mapsDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-[#103354] shadow-[0_8px_22px_rgba(6,22,40,0.28)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                  >
                    <span>Get Directions</span>
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path d="M4.5 11.5 11.5 4.5" />
                      <path d="M5.5 4.5h6v6" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* Direct WhatsApp Consultation Panel (5 cols) */}
            <div
              id="whatsapp-booking"
              data-whatsapp-panel
              className="lg:col-span-5 flex flex-col"
            >
              <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[28px] border border-cyan-200/28 bg-white/12 p-6 sm:p-8 backdrop-blur-xl shadow-[0_24px_60px_rgba(6,22,40,0.3),inset_0_1px_0_rgba(255,255,255,0.2)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-300/14 blur-3xl"
                />

                <div>
                  <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-300/35 bg-emerald-400/15 px-3.5 py-1.5 text-emerald-100">
                    <WhatsAppIcon className="h-4 w-4 text-emerald-300" />
                    <span className="text-[11px] font-medium uppercase tracking-[0.18em]">
                      INSTANT WHATSAPP DESK
                    </span>
                  </div>

                  <h2 className="mt-5 text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] leading-[1.15] text-white">
                    Chat with us on WhatsApp.
                  </h2>

                  <p className="mt-2.5 text-[14.5px] leading-[1.65] text-white/82">
                    Message {CLINIC_INFO.name} directly on WhatsApp to ask questions, check slot
                    availability, or schedule your visit with {CLINIC_INFO.doctor}.
                  </p>

                  {/* Quick Topic Selector for Pre-filled WhatsApp Message */}
                  <div className="mt-6">
                    <p className="text-[11.5px] font-medium uppercase tracking-[0.16em] text-cyan-100/80">
                      Choose a treatment topic
                    </p>
                    <div
                      role="group"
                      aria-label="Select treatment topic for WhatsApp message"
                      className="mt-3 flex flex-wrap gap-2"
                    >
                      {WHATSAPP_TOPICS.map((topic) => {
                        const isSelected = selectedTopic === topic;
                        return (
                          <button
                            key={topic}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedTopic(topic)}
                            className={`cursor-pointer rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${
                              isSelected
                                ? "bg-white text-[#103354] shadow-[0_6px_18px_rgba(165,243,252,0.28)]"
                                : "border border-white/22 bg-[#0f2f4f]/50 text-white/85 hover:bg-white/16 hover:text-white"
                            }`}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Primary WhatsApp & Phone Action Block */}
                <div className="mt-8 space-y-3 border-t border-white/14 pt-6">
                  <a
                    href={CLINIC_INFO.whatsappTopicUrl(selectedTopic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-6 py-4 text-[14.5px] font-semibold text-[#103354] shadow-[0_14px_34px_rgba(6,22,40,0.3)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(165,243,252,0.34)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/90"
                  >
                    <WhatsAppIcon className="h-5 w-5 text-[#128C7E]" />
                    <span>Message on WhatsApp</span>
                  </a>

                  <a
                    href={CLINIC_INFO.phoneHref}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-white/24 bg-[#0f2f4f]/55 px-6 py-3.5 text-[13.5px] font-medium text-white transition-all duration-300 hover:border-cyan-200/50 hover:bg-[#133b63]/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
                  >
                    <span>Or call {CLINIC_INFO.phoneDisplay}</span>
                  </a>

                  <p className="pt-1 text-center text-[12px] text-white/70">
                    {CLINIC_INFO.hours.days}: {CLINIC_INFO.hours.morning} &bull;{" "}
                    {CLINIC_INFO.hours.evening}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: FINAL CTA */}
      <section
        id="contact-final-cta"
        data-section-final-cta
        aria-label="Contact Suhaas Dental Care Final Call to Action"
        className="relative w-full bg-gradient-to-b from-[#2e5d8b] to-[#5283b3] pt-4 pb-16 sm:pb-20 lg:pb-24"
      >
        <div className="relative z-10 mx-auto max-w-[1140px] px-5 sm:px-8 lg:px-12">
          <div
            data-contact-final-cta
            className="relative overflow-hidden rounded-[32px] border border-white/25 bg-[#113557]/80 px-6 py-12 sm:px-12 sm:py-16 text-center backdrop-blur-xl shadow-[0_30px_70px_rgba(8,28,50,0.34),inset_0_1px_0_rgba(255,255,255,0.2)]"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-[240px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/20 blur-3xl"
            />

            <p className="relative text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-200/90">
              {CLINIC_INFO.name}
            </p>

            <h2 className="relative mt-3 text-[28px] sm:text-[38px] lg:text-[44px] font-semibold tracking-[-0.025em] leading-[1.12] text-white">
              Your smile deserves expert care.
            </h2>

            <p className="relative mx-auto mt-4 max-w-[540px] text-[14.5px] sm:text-[16px] leading-[1.65] text-white/82">
              Chat on WhatsApp, call {CLINIC_INFO.name}, or get turn-by-turn directions to our
              Dondaparthy clinic in Visakhapatnam, Monday through Saturday.
            </p>

            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href={CLINIC_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-[14.5px] font-semibold text-[#103354] shadow-[0_16px_38px_rgba(6,22,40,0.3)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5 hover:shadow-[0_20px_44px_rgba(165,243,252,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/90"
              >
                <WhatsAppIcon className="h-4.5 w-4.5 text-[#128C7E]" />
                <span>WhatsApp Us</span>
              </a>

              <a
                href={CLINIC_INFO.phoneHref}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/28 bg-white/14 px-6 py-3.5 text-[14px] font-medium text-white backdrop-blur-md transition-all duration-300 hover:border-cyan-200/50 hover:bg-white/22 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 text-cyan-200"
                  aria-hidden="true"
                >
                  <path d="M3.8 4.2A1.7 1.7 0 0 1 5.5 2.5h2.2c.7 0 1.3.5 1.5 1.2l.6 2.5c.1.6-.1 1.2-.6 1.5l-1.3.9a11.3 11.3 0 0 0 4.5 4.5l.9-1.3c.3-.5.9-.7 1.5-.6l2.5.6c.7.2 1.2.8 1.2 1.5v2.2a1.7 1.7 0 0 1-1.7 1.7C9.6 17.5 2.5 10.4 2.5 4.2Z" />
                </svg>
                <span>Call {CLINIC_INFO.phoneDisplay}</span>
              </a>

              <a
                href={CLINIC_INFO.mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/28 bg-white/14 px-6 py-3.5 text-[14px] font-medium text-white backdrop-blur-md transition-all duration-300 hover:border-cyan-200/50 hover:bg-white/22 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
              >
                <span>Get Directions</span>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="M4.5 11.5 11.5 4.5" />
                  <path d="M5.5 4.5h6v6" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
