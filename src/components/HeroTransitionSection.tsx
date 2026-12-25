"use client";

import React, { useEffect, useRef } from "react";
import { Bodoni_Moda, Syne } from "next/font/google";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DentalGridLayer } from "./DentalGridLayer";

gsap.registerPlugin(ScrollTrigger);

const syne = Syne({
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

interface TextSegment {
  text: string;
  className?: string;
}

const LINE_ONE_SEGMENTS: readonly TextSegment[] = [
  {
    text: "Where",
    className:
      "block mb-2 md:mb-0 md:inline font-sans text-[11px] md:text-[0.26em] font-medium uppercase tracking-[0.38em] md:tracking-[0.34em] text-cyan-200/82 md:align-middle md:mr-5",
  },
  {
    text: "Precision",
    className: `${syne.className} block md:inline font-bold tracking-[-0.035em] md:tracking-[-0.04em] text-white`,
  },
];

const LINE_TWO_SEGMENTS: readonly TextSegment[] = [
  {
    text: "Meets the",
    className: "font-sans font-light tracking-[-0.02em] text-white/78",
  },
];

const LINE_THREE_SEGMENTS: readonly TextSegment[] = [
  {
    text: "Art of Smiling.",
    className: `${bodoniModa.className} italic font-normal text-[#c8f4ff] drop-shadow-[0_12px_40px_rgba(114,224,255,0.28)]`,
  },
];

function CharacterLine({
  segments,
  wrapperClassName,
}: {
  segments: readonly TextSegment[];
  wrapperClassName: string;
}) {
  return (
    <span aria-hidden="true" className={wrapperClassName}>
      {segments.map((seg, segIdx) => {
        const tokens = seg.text.split(/( )/);
        return (
          <span key={segIdx} className={seg.className}>
            {tokens.map((token, tokIdx) => {
              if (token === " ") {
                return <React.Fragment key={tokIdx}> </React.Fragment>;
              }
              if (!token) return null;
              return (
                <span key={tokIdx} className="inline-block whitespace-nowrap">
                  {Array.from(token).map((char, charIdx) => (
                    <span
                      key={charIdx}
                      data-trans-char
                      className="inline-block will-change-[transform,opacity,filter] motion-safe:opacity-0 motion-reduce:opacity-100"
                    >
                      {char}
                    </span>
                  ))}
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

export function HeroTransitionSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const bgEl = section.querySelector<HTMLElement>("[data-trans-bg]");
        const eyebrowEl = section.querySelector<HTMLElement>("[data-trans-eyebrow]");
        const ruleEl = section.querySelector<HTMLElement>("[data-trans-rule]");
        const chars = gsap.utils.toArray<HTMLElement>("[data-trans-char]", section);

        if (!bgEl || !eyebrowEl || !ruleEl || !chars.length) return;

        // Initial state: background & grid transparent, all characters hidden and slightly softened
        gsap.set(bgEl, { opacity: 0 });
        gsap.set(eyebrowEl, { opacity: 0, y: 10 });
        gsap.set(ruleEl, { scaleX: 0, opacity: 0 });
        gsap.set(chars, { opacity: 0, y: 14, filter: "blur(5px)" });

        // Stage 1: Reveal deep navy + architectural cyan grid first when scrolling past Hero
        gsap.to(bgEl, {
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top 96%",
            end: "top 12%",
            scrub: 0.6,
            refreshPriority: 2,
            invalidateOnRefresh: true,
          },
        });

        // Stages 2-3: Pinned section with balanced letter-by-letter fade + optical focus
        const getScrollDistance = () =>
          window.innerWidth < 1024 ? 1750 : 2700;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${getScrollDistance()}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.9,
            anticipatePin: 1,
            refreshPriority: 1,
            invalidateOnRefresh: true,
          },
        });

        tl.to(eyebrowEl, { opacity: 1, y: 0, duration: 0.35, ease: "none" }, 0.2)
          .to(ruleEl, { scaleX: 1, opacity: 1, duration: 0.4, ease: "none" }, 0.28)
          .to(
            chars,
            {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              duration: 0.48,
              stagger: 0.15,
              ease: "sine.inOut",
            },
            0.48
          )
          // Generous final hold so every letter finishes cleanly before releasing into About
          .to({}, { duration: 1.05 });
      }, section);

      const refreshId = requestAnimationFrame(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      });

      return () => {
        cancelAnimationFrame(refreshId);
        ctx.revert();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Suhaas Dental Care Philosophy"
      className="relative flex h-[100lvh] min-h-[100svh] md:h-[100svh] w-full items-start md:items-center justify-center overflow-hidden bg-[#7fb3df] px-5 sm:px-10 lg:px-16"
    >
      {/* Preserved Deep Navy & Cyan Architectural Grid Reveal */}
      <div
        data-trans-bg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#08192c] motion-safe:opacity-0 motion-reduce:opacity-100"
      >
        <DentalGridLayer />
        <div className="absolute inset-0 bg-[radial-gradient(62%_48%_at_50%_52%,rgba(114,224,255,0.10)_0%,rgba(16,51,84,0.28)_48%,transparent_80%)]" />
      </div>

      {/* Asymmetrical Editorial-Futuristic Typography (centered symmetrically on mobile, stepped on md+) */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1140px] min-h-[calc(100svh-70px)] mt-[70px] pb-[10svh] md:min-h-0 md:mt-0 md:pb-0 flex-col items-center justify-center md:items-start">
        <div className="flex w-full md:w-auto flex-col items-center md:items-start">
          <p
            data-trans-eyebrow
            className={`${syne.className} text-center md:text-left text-[9.5px] sm:text-[11px] font-medium uppercase tracking-[0.24em] sm:tracking-[0.36em] text-cyan-200/75 motion-safe:opacity-0 motion-reduce:opacity-100`}
          >
            Suhaas Dental Care • Clinical Philosophy
          </p>

          <div
            data-trans-rule
            aria-hidden="true"
            className="mt-3 mb-6 sm:mt-4 sm:mb-10 h-px w-24 sm:w-36 origin-center md:origin-left bg-gradient-to-r from-transparent via-cyan-200/65 to-transparent md:from-cyan-200/70 md:via-cyan-200/30 md:to-transparent motion-safe:opacity-0 motion-reduce:opacity-100"
          />
        </div>

        <blockquote className="flex w-full flex-col items-center md:items-stretch text-center md:text-left">
          <span className="sr-only">
            Where Precision Meets the Art of Smiling.
          </span>

          {/* Step 1 — Centered on mobile, left-anchored on desktop */}
          <CharacterLine
            segments={LINE_ONE_SEGMENTS}
            wrapperClassName="block w-full md:w-auto py-0.5 sm:py-1.5 text-[clamp(2.2rem,10.5vw,3.6rem)] md:text-[72px] lg:text-[88px] xl:text-[98px] leading-[1.04] md:leading-[1.02]"
          />

          {/* Step 2 — Balanced responsive bridge */}
          <CharacterLine
            segments={LINE_TWO_SEGMENTS}
            wrapperClassName="mt-2 sm:mt-3 block w-full md:w-auto md:pl-[12%] lg:pl-[18%] py-0.5 sm:py-1 text-[clamp(1.6rem,6.8vw,2.5rem)] md:text-[50px] lg:text-[60px] xl:text-[68px] leading-[1.12] md:leading-[1.1]"
          />

          {/* Step 3 — Centered sculptural Bodoni Moda finale on mobile, right-anchored on desktop */}
          <CharacterLine
            segments={LINE_THREE_SEGMENTS}
            wrapperClassName="mt-1 sm:mt-2 block w-full md:w-auto md:self-end md:text-right px-1 sm:px-3 py-1 sm:py-2 text-[clamp(2.55rem,11.8vw,4.75rem)] md:text-[96px] lg:text-[116px] xl:text-[132px] tracking-[-0.02em] md:tracking-[-0.025em] leading-[1.04] md:leading-[1.02]"
          />
        </blockquote>
      </div>
    </section>
  );
}
