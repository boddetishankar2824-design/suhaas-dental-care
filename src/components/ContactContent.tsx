"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CLINIC_INFO, WHATSAPP_TOPICS } from "@/data/contact";
import { registerSafeReveal } from "@/lib/useSectionReveal";
import { DentalGridLayer } from "./DentalGridLayer";

gsap.registerPlugin(ScrollTrigger);

function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.76 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.82 2.02.89 2.17.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.45.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
    </svg>
  );
}

export function ContactContent() {
  const rootRef = useRef<HTMLElement>(null);
  const [selectedTopic, setSelectedTopic] = useState<string>(WHATSAPP_TOPICS[0]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cleanups: Array<{ disconnect: () => void }> = [];
      const ctx = gsap.context(() => {
        cleanups.push(
          registerSafeReveal(root, "[data-contact-reveal]", { y: 20, opacity: 0 }, 0.08),
          registerSafeReveal(root, "[data-contact-info-card]", { y: 20, opacity: 0 }, 0.08)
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
      id="contact"
      ref={rootRef}
      aria-label="Contact Suhaas Dental Care"
      className="relative w-full overflow-hidden scroll-mt-[70px] bg-gradient-to-b from-[#204872] via-[#1b3f65] to-[#112e4b] pt-16 sm:pt-20 lg:pt-24 pb-12 sm:pb-16"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <DentalGridLayer />
        <div className="absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_20%,rgba(143,225,255,0.14),transparent_72%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div data-contact-reveal className="mx-auto max-w-[680px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/12 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
            <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-cyan-100">
              CONTACT SUHAAS DENTAL CARE
            </span>
          </div>

          <h2 className="mt-4 text-[32px] sm:text-[44px] lg:text-[48px] font-semibold tracking-[-0.025em] leading-[1.09] text-white drop-shadow-[0_4px_24px_rgba(8,24,44,0.26)]">
            Let&apos;s make your next smile happen.
          </h2>

          <p className="mx-auto mt-4 max-w-[560px] text-[15px] sm:text-[16px] leading-[1.65] text-white/85">
            Visit us in Dondaparthy, Visakhapatnam or reach out via WhatsApp or phone for
            guidance with {CLINIC_INFO.doctor}.
          </p>
        </div>

        {/* 4 Clinic Information Cards */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Phone */}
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

          {/* Address */}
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

          {/* Opening Hours */}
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

          {/* Doctor Info */}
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
              <p className="mt-1 text-[13.5px] text-white/85">{CLINIC_INFO.specialization}</p>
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

        {/* Google Maps & WhatsApp Consultation */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          <div data-contact-reveal className="lg:col-span-7 flex flex-col">
            <div className="relative flex flex-1 flex-col overflow-hidden rounded-[28px] border border-cyan-200/32 bg-[#0e2a46]/70 p-2.5 sm:p-3 backdrop-blur-xl shadow-[0_28px_68px_rgba(5,18,34,0.42),0_0_40px_rgba(103,232,249,0.12)]">
              <div className="relative flex-1 min-h-[320px] sm:min-h-[400px] w-full overflow-hidden rounded-[22px] border border-white/14 bg-[#103252]">
                <iframe
                  title="Suhaas Dental Care Google Map Location"
                  src={CLINIC_INFO.mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="h-full min-h-[320px] sm:min-h-[400px] w-full border-0"
                />
              </div>

              <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-white/14 bg-[#113355]/75 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-left">
                  <p className="text-[13.5px] font-semibold text-white">{CLINIC_INFO.name}</p>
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
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
                    <path d="M4.5 11.5 11.5 4.5" />
                    <path d="M5.5 4.5h6v6" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div data-contact-reveal className="lg:col-span-5 flex flex-col">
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

                <h3 className="mt-5 text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] leading-[1.15] text-white">
                  Chat with us on WhatsApp.
                </h3>

                <p className="mt-2.5 text-[14.5px] leading-[1.65] text-white/82">
                  Message {CLINIC_INFO.name} directly on WhatsApp to ask questions, check slot
                  availability, or schedule your visit with {CLINIC_INFO.doctor}.
                </p>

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

        {/* Minimal Footer Strip */}
        <footer data-contact-reveal className="mt-14 border-t border-white/14 pt-7 text-center text-[12.5px] text-white/68">
          <p>
            {CLINIC_INFO.name} &bull; {CLINIC_INFO.doctor} ({CLINIC_INFO.specialization}) &bull;{" "}
            {CLINIC_INFO.phoneDisplay}
          </p>
        </footer>
      </div>
    </section>
  );
}
