"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bodoni_Moda } from "next/font/google";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DentalGridLayer } from "./DentalGridLayer";

gsap.registerPlugin(ScrollTrigger);

const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["italic", "normal"],
  display: "swap",
});

const TOTAL_FRAMES = 192;
const KEYFRAME_STRIDE = 8;
const FETCH_CONCURRENCY = 6;
const MAX_DECODED_DESKTOP = 120;
const MAX_DECODED_MOBILE = 64;
const EVICTION_WINDOW = 16;

interface StoryStage {
  id: number;
  step: string;
  eyebrow: string;
  headlineLead: string;
  headlineAccent: string;
  description: string;
  desktopPos: string;
  alignRight?: boolean;
}

const STORY_STAGES: readonly StoryStage[] = [
  {
    id: 1,
    step: "01 / 03",
    eyebrow: "Anatomical Study",
    headlineLead: "Precision in",
    headlineAccent: "every detail.",
    description:
      "Smooth three-dimensional geometry reveals cusp symmetry, enamel contour, and root form across every angle.",
    desktopPos: "md:left-8 lg:left-14 md:top-[30%]",
  },
  {
    id: 2,
    step: "02 / 03",
    eyebrow: "Digital Diagnostics",
    headlineLead: "Where technology",
    headlineAccent: "meets care.",
    description:
      "Visualizing structural balance in full 360-degree clarity supports calm, conservative treatment planning.",
    desktopPos: "md:right-8 lg:right-14 md:top-[32%]",
    alignRight: true,
  },
  {
    id: 3,
    step: "03 / 03",
    eyebrow: "Suhaas Dental Care",
    headlineLead: "Designed around",
    headlineAccent: "your smile.",
    description:
      "Restorative and cosmetic dentistry crafted around natural tooth architecture and lasting comfort.",
    desktopPos: "md:left-8 lg:left-14 md:top-[34%]",
  },
];

function frameUrl(variant: "desktop" | "mobile", index: number): string {
  const num = String(index + 1).padStart(3, "0");
  return `/frames-optimized/tooth-rotation/${variant}/frame-${num}.webp`;
}

function isPinnedKeyframe(index: number): boolean {
  return index === 0 || index === TOTAL_FRAMES - 1 || index % KEYFRAME_STRIDE === 0;
}

export function ToothRotationSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const angleLabelRef = useRef<HTMLSpanElement>(null);

  const [firstFrameReady, setFirstFrameReady] = useState(false);

  const blobsRef = useRef<Array<Blob | null>>(
    Array.from({ length: TOTAL_FRAMES }, () => null)
  );
  const bitmapsRef = useRef<Array<ImageBitmap | HTMLImageElement | null>>(
    Array.from({ length: TOTAL_FRAMES }, () => null)
  );
  const decodedCountRef = useRef(0);
  const inflightFetchRef = useRef<Set<number>>(new Set());
  const inflightDecodeRef = useRef<Set<number>>(new Set());
  const failedRef = useRef<Set<number>>(new Set());
  const activeFrameRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const rafDrawIdRef = useRef(0);
  const variantRef = useRef<"desktop" | "mobile">("desktop");
  const requestNearbyRef = useRef<((centerIndex: number) => void) | null>(null);

  const isBitmapReady = (
    item: ImageBitmap | HTMLImageElement | null
  ): item is ImageBitmap | HTMLImageElement => {
    if (!item) return false;
    if (item instanceof HTMLImageElement) {
      return item.complete && item.naturalWidth > 0;
    }
    return item.width > 0 && item.height > 0;
  };

  // Evict farthest non-keyframe decoded bitmaps when approaching mobile/desktop cap
  const enforceBitmapBudget = (centerIndex: number, maxDecoded: number) => {
    if (decodedCountRef.current <= maxDecoded) return;
    const bitmaps = bitmapsRef.current;

    let farthestIdx = -1;
    let maxDist = -1;
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      if (!bitmaps[i] || isPinnedKeyframe(i)) continue;
      const dist = Math.abs(i - centerIndex);
      if (dist > EVICTION_WINDOW && dist > maxDist) {
        maxDist = dist;
        farthestIdx = i;
      }
    }

    if (farthestIdx !== -1) {
      const target = bitmaps[farthestIdx];
      bitmaps[farthestIdx] = null;
      decodedCountRef.current = Math.max(0, decodedCountRef.current - 1);
      if (target && "close" in target && typeof target.close === "function") {
        target.close();
      }
    }
  };

  // Render exact frame or nearest decoded fallback proportionally onto DPR-scaled canvas
  const drawFrame = (index: number, force = false) => {
    const canvas = canvasRef.current;
    const container = stageBoxRef.current;
    if (!canvas || !container) return;

    const bitmaps = bitmapsRef.current;
    let media = bitmaps[index];
    let resolvedIndex = index;

    if (!isBitmapReady(media)) {
      // Request priority decode/fetch near current scroll playhead
      requestNearbyRef.current?.(index);

      for (let delta = 1; delta < TOTAL_FRAMES; delta++) {
        const prevIdx = index - delta;
        const nextIdx = index + delta;
        if (prevIdx >= 0 && isBitmapReady(bitmaps[prevIdx])) {
          media = bitmaps[prevIdx];
          resolvedIndex = prevIdx;
          break;
        }
        if (nextIdx < TOTAL_FRAMES && isBitmapReady(bitmaps[nextIdx])) {
          media = bitmaps[nextIdx];
          resolvedIndex = nextIdx;
          break;
        }
      }
    }

    if (!isBitmapReady(media)) return;
    if (!force && lastDrawnFrameRef.current === resolvedIndex) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const iw =
      media instanceof HTMLImageElement ? media.naturalWidth : media.width;
    const ih =
      media instanceof HTMLImageElement ? media.naturalHeight : media.height;

    const isPortrait = targetH > targetW;

    if (isPortrait) {
      // Seamless studio pearl-silver canvas filling portrait viewport edge-to-edge
      const bgGrad = ctx.createLinearGradient(0, 0, 0, targetH);
      bgGrad.addColorStop(0, "#eef0f2");
      bgGrad.addColorStop(0.45, "#f2f3f5");
      bgGrad.addColorStop(1, "#e5e8ed");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, targetW, targetH);

      // Fit full tooth morphology (~28% source width, ~75% source height) balanced above editorial text
      const scale = Math.min(
        (targetW * 0.68) / (iw * 0.28),
        (targetH * 0.45) / (ih * 0.75)
      );
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (targetW - dw) * 0.5;
      const dy = targetH * 0.405 - dh * 0.5;

      ctx.drawImage(media, dx, dy, dw, dh);

      // Feather top & bottom strip borders into portrait canvas with zero seam
      const featherTop = Math.max(24, dh * 0.08);
      const topGrad = ctx.createLinearGradient(0, dy - 2, 0, dy + featherTop);
      topGrad.addColorStop(0, "#eff1f3");
      topGrad.addColorStop(1, "rgba(239, 241, 243, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, Math.max(0, dy - 2), targetW, featherTop + 2);

      const featherBot = Math.max(28, dh * 0.09);
      const botStart = dy + dh - featherBot;
      const botGrad = ctx.createLinearGradient(0, botStart, 0, dy + dh + 2);
      botGrad.addColorStop(0, "rgba(235, 237, 240, 0)");
      botGrad.addColorStop(1, "#eceef1");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, botStart, targetW, featherBot + 4);
    } else {
      const scale = Math.max(targetW / iw, targetH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (targetW - dw) * 0.5;
      const dy = (targetH - dh) * 0.5;

      ctx.fillStyle = "#eaecef";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(media, dx, dy, dw, dh);
    }

    lastDrawnFrameRef.current = resolvedIndex;
  };

  const scheduleDraw = (force = false) => {
    if (force) lastDrawnFrameRef.current = -1;
    if (rafDrawIdRef.current) return;
    rafDrawIdRef.current = requestAnimationFrame(() => {
      rafDrawIdRef.current = 0;
      drawFrame(activeFrameRef.current, force);
    });
  };

  const updateTelemetry = (frameIdx: number) => {
    const progress = frameIdx / (TOTAL_FRAMES - 1);
    if (angleLabelRef.current) {
      const deg = Math.round(progress * 360);
      angleLabelRef.current.textContent = `${String(deg).padStart(3, "0")}°`;
    }
  };

  // Deferred priority loader + sliding bounded ImageBitmap cache
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let cancelled = false;
    let started = false;
    const abortController = new AbortController();
    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isMobileViewport = window.innerWidth < 768;
    variantRef.current = isMobileViewport ? "mobile" : "desktop";
    const activeVariant = variantRef.current;
    const maxDecoded = isMobileViewport
      ? MAX_DECODED_MOBILE
      : MAX_DECODED_DESKTOP;

    const decodeBlob = async (index: number, blob: Blob): Promise<void> => {
      if (
        cancelled ||
        isBitmapReady(bitmapsRef.current[index]) ||
        inflightDecodeRef.current.has(index)
      ) {
        return;
      }
      inflightDecodeRef.current.add(index);

      try {
        let decoded: ImageBitmap | HTMLImageElement;
        if (typeof createImageBitmap === "function") {
          decoded = await createImageBitmap(blob);
        } else {
          decoded = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new window.Image();
            const objUrl = URL.createObjectURL(blob);
            img.decoding = "async";
            img.onload = () => {
              URL.revokeObjectURL(objUrl);
              resolve(img);
            };
            img.onerror = () => {
              URL.revokeObjectURL(objUrl);
              reject(new Error("Image decode failed"));
            };
            img.src = objUrl;
          });
        }

        if (cancelled) {
          if ("close" in decoded && typeof decoded.close === "function") {
            decoded.close();
          }
          return;
        }

        bitmapsRef.current[index] = decoded;
        decodedCountRef.current += 1;
        enforceBitmapBudget(activeFrameRef.current, maxDecoded);

        if (index === 0) {
          setFirstFrameReady(true);
        }
        if (
          index === activeFrameRef.current ||
          Math.abs(index - activeFrameRef.current) <= 2 ||
          lastDrawnFrameRef.current === -1
        ) {
          scheduleDraw(true);
        }
      } catch {
        failedRef.current.add(index);
      } finally {
        inflightDecodeRef.current.delete(index);
      }
    };

    const fetchAndDecodeFrame = async (index: number): Promise<void> => {
      if (
        cancelled ||
        index < 0 ||
        index >= TOTAL_FRAMES ||
        failedRef.current.has(index)
      ) {
        return;
      }

      if (isBitmapReady(bitmapsRef.current[index])) return;

      const existingBlob = blobsRef.current[index];
      if (existingBlob) {
        await decodeBlob(index, existingBlob);
        return;
      }

      if (inflightFetchRef.current.has(index)) return;
      inflightFetchRef.current.add(index);

      try {
        const res = await fetch(frameUrl(activeVariant, index), {
          cache: "force-cache",
          signal: abortController.signal,
        });
        if (!res.ok) {
          failedRef.current.add(index);
          return;
        }
        const blob = await res.blob();
        if (cancelled) return;
        blobsRef.current[index] = blob;
        await decodeBlob(index, blob);
      } catch {
        if (!cancelled) {
          failedRef.current.add(index);
        }
      } finally {
        inflightFetchRef.current.delete(index);
      }
    };

    // Priority decode/fetch around scroll center on scrub
    requestNearbyRef.current = (centerIndex: number) => {
      if (cancelled || !started) return;
      const targets = [centerIndex];
      for (let d = 1; d <= 6; d++) {
        if (centerIndex + d < TOTAL_FRAMES) targets.push(centerIndex + d);
        if (centerIndex - d >= 0) targets.push(centerIndex - d);
      }
      for (const idx of targets) {
        if (!isBitmapReady(bitmapsRef.current[idx]) && !failedRef.current.has(idx)) {
          void fetchAndDecodeFrame(idx);
        }
      }
    };

    const startPreload = async () => {
      if (started || cancelled) return;
      started = true;

      // 1. Frame 0 renders first so opening frame is immediate
      await fetchAndDecodeFrame(0);
      if (cancelled || isReduced) return;

      // 2. Priority queue: immediate nearby frames (1..16) -> sparse keyframes -> full 192
      const queue: number[] = [];
      const seen = new Set<number>([0]);

      for (let i = 1; i <= 16 && i < TOTAL_FRAMES; i++) {
        seen.add(i);
        queue.push(i);
      }
      for (let i = KEYFRAME_STRIDE; i < TOTAL_FRAMES; i += KEYFRAME_STRIDE) {
        if (!seen.has(i)) {
          seen.add(i);
          queue.push(i);
        }
      }
      for (let i = 1; i < TOTAL_FRAMES; i++) {
        if (!seen.has(i)) queue.push(i);
      }

      let cursor = 0;
      const worker = async () => {
        while (!cancelled && cursor < queue.length) {
          const idx = queue[cursor++];
          await fetchAndDecodeFrame(idx);
        }
      };

      await Promise.all(
        Array.from({ length: FETCH_CONCURRENCY }, () => worker())
      );
    };

    const checkProximityAndStart = () => {
      if (started || cancelled) return;
      const rect = section.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 1200 && rect.bottom >= -400) {
        void startPreload();
        observer.disconnect();
        window.removeEventListener("scroll", checkProximityAndStart);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void startPreload();
          observer.disconnect();
          window.removeEventListener("scroll", checkProximityAndStart);
        }
      },
      { rootMargin: "1200px 0px", threshold: 0 }
    );
    observer.observe(section);
    window.addEventListener("scroll", checkProximityAndStart, { passive: true });
    checkProximityAndStart();

    const resizeObserver = new ResizeObserver(() => {
      scheduleDraw(true);
    });
    if (stageBoxRef.current) {
      resizeObserver.observe(stageBoxRef.current);
    }

    const bitmapsSnapshot = bitmapsRef.current;
    const blobsSnapshot = blobsRef.current;

    return () => {
      cancelled = true;
      requestNearbyRef.current = null;
      abortController.abort();
      observer.disconnect();
      window.removeEventListener("scroll", checkProximityAndStart);
      resizeObserver.disconnect();
      if (rafDrawIdRef.current) {
        cancelAnimationFrame(rafDrawIdRef.current);
        rafDrawIdRef.current = 0;
      }
      bitmapsSnapshot.forEach((bmp, i) => {
        if (bmp && "close" in bmp && typeof bmp.close === "function") {
          bmp.close();
        }
        bitmapsSnapshot[i] = null;
      });
      blobsSnapshot.fill(null);
      decodedCountRef.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // GSAP ScrollTrigger pinned 192-frame scrubbing + synchronized minimal typography
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const playhead = { frame: 0 };
        const stage1 = section.querySelector<HTMLElement>(
          "[data-tooth-stage='1']"
        );
        const stage2 = section.querySelector<HTMLElement>(
          "[data-tooth-stage='2']"
        );
        const stage3 = section.querySelector<HTMLElement>(
          "[data-tooth-stage='3']"
        );

        if (stage1 && stage2 && stage3) {
          gsap.set([stage1, stage2, stage3], { opacity: 0, y: 18 });
        }

        const getScrollDistance = () =>
          window.innerWidth < 1024 ? 2100 : 2900;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${getScrollDistance()}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.65,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Continuous scroll-controlled 192-frame rotation (0 -> 191)
        tl.to(
          playhead,
          {
            frame: TOTAL_FRAMES - 1,
            duration: 10,
            ease: "none",
            onUpdate: () => {
              const nextIdx = Math.min(
                TOTAL_FRAMES - 1,
                Math.max(0, Math.round(playhead.frame))
              );
              if (nextIdx !== activeFrameRef.current) {
                activeFrameRef.current = nextIdx;
                scheduleDraw(false);
                updateTelemetry(nextIdx);
              }
            },
          },
          0
        );

        // Editorial typography fades synced strictly to scroll progress
        if (stage1 && stage2 && stage3) {
          tl.to(stage1, { opacity: 1, y: 0, duration: 0.75, ease: "power2.out" }, 0.35)
            .to(stage1, { opacity: 0, y: -14, duration: 0.65, ease: "power2.in" }, 2.75)
            .to(stage2, { opacity: 1, y: 0, duration: 0.75, ease: "power2.out" }, 3.55)
            .to(stage2, { opacity: 0, y: -14, duration: 0.65, ease: "power2.in" }, 6.1)
            .to(stage3, { opacity: 1, y: 0, duration: 0.75, ease: "power2.out" }, 6.85);
        }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      ref={sectionRef}
      data-tooth-study="true"
      aria-label="360 Degree Dental Tooth Rotation Study"
      className="relative block h-[100lvh] min-h-[100svh] md:h-[100svh] w-full overflow-hidden bg-[#eaecef] motion-reduce:bg-gradient-to-b motion-reduce:from-[#325f8f] motion-reduce:via-[#1c4269] motion-reduce:to-[#325f8f] motion-reduce:h-auto motion-reduce:min-h-0 motion-reduce:py-16"
    >
      {/* Architectural grid only needed in stacked reduced-motion band */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden motion-reduce:block absolute inset-0 overflow-hidden"
      >
        <DentalGridLayer />
      </div>

      {/* Minimal Top Telemetry Strip (identical across mobile & desktop) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto w-full max-w-[1400px] px-5 pt-[84px] md:px-10 lg:px-14 md:pt-[88px] motion-reduce:static motion-reduce:pt-0 motion-reduce:pb-6">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#0891b2] motion-reduce:bg-cyan-300 motion-reduce:shadow-[0_0_8px_#67e8f9]" />
            <span className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.22em] text-[#0f345b]/84 motion-reduce:text-cyan-100/95">
              3D Morphology Study
            </span>
          </div>

          <div className="inline-flex items-center gap-2.5">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#0f345b]/60 motion-reduce:text-white/70">
              Angle
            </span>
            <span
              ref={angleLabelRef}
              className="font-mono text-[13px] sm:text-[14px] font-semibold text-[#0c2745] motion-reduce:text-cyan-200 tabular-nums"
            >
              000°
            </span>
          </div>
        </div>
      </div>

      {/* Full-Viewport Seamless 16:9 Canvas Stage (mobile & desktop unified) */}
      <div className="absolute inset-0 z-10 flex items-center justify-center motion-reduce:static motion-reduce:inset-auto motion-reduce:px-5 sm:motion-reduce:px-8 md:motion-reduce:px-12">
        <div
          ref={stageBoxRef}
          className="relative h-full w-full motion-reduce:max-w-[1100px] motion-reduce:aspect-[16/9] motion-reduce:h-auto overflow-hidden motion-reduce:rounded-[28px] motion-reduce:border motion-reduce:border-white/25 bg-[#eaecef] motion-reduce:shadow-[0_24px_60px_rgba(8,24,44,0.38)]"
        >
          <canvas
            ref={canvasRef}
            aria-label="Interactive scroll-controlled 3D rotating molar tooth sequence"
            className="block h-full w-full"
          />

          {/* Subtle top studio mist & bottom coastal blend into Services */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#eaeef2]/82 via-[#e8ecf0]/35 to-transparent motion-reduce:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 md:h-28 bg-gradient-to-t from-[#325f8f]/65 via-[#325f8f]/18 to-transparent"
          />

          {/* Feather-soft radial blend masking the bottom-right studio corner mark */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute bottom-0 right-0 h-20 w-40"
            style={{
              background:
                "radial-gradient(ellipse 88% 88% at 96% 96%, rgba(50, 95, 143, 0.8) 0%, rgba(50, 95, 143, 0.3) 50%, rgba(50, 95, 143, 0) 80%)",
            }}
          />

          {/* Minimal loading veil strictly before Frame 0 renders */}
          {!firstFrameReady && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#0e2a47]/80 text-white backdrop-blur-sm">
              <span
                aria-hidden="true"
                className="h-5 w-5 animate-spin rounded-full border-2 border-cyan-200/30 border-t-cyan-200"
              />
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-100/90">
                Preparing 3D Study...
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Minimal Editorial Typography in Negative Space (unified across mobile & desktop) */}
      <div className="pointer-events-none absolute inset-0 z-20 mx-auto w-full max-w-[1400px] motion-reduce:static motion-reduce:inset-auto motion-reduce:px-5 sm:motion-reduce:px-12 motion-reduce:pt-10 motion-reduce:pb-0">
        <div className="relative h-full w-full motion-reduce:grid motion-reduce:grid-cols-1 motion-reduce:gap-6 sm:motion-reduce:grid-cols-3">
          {STORY_STAGES.map((stage) => (
            <article
              key={stage.id}
              data-tooth-stage={stage.id}
              className={`absolute inset-x-6 top-[66%] mx-auto max-w-[340px] text-center md:inset-x-auto md:bottom-auto md:mx-0 ${stage.desktopPos} ${
                stage.alignRight ? "md:text-right" : "md:text-left"
              } md:max-w-[265px] lg:max-w-[365px] xl:max-w-[420px] md:motion-reduce:max-w-none md:motion-reduce:text-left motion-safe:opacity-0 motion-reduce:static motion-reduce:opacity-100`}
            >
              <div
                className={`flex items-center justify-center gap-3 ${
                  stage.alignRight
                    ? "md:justify-end md:motion-reduce:justify-start"
                    : "md:justify-start"
                }`}
              >
                <span className="text-[11.5px] sm:text-[12px] lg:text-[13px] font-mono font-semibold tracking-[0.14em] text-[#0891b2] motion-reduce:text-cyan-300">
                  {stage.step}
                </span>
                <span className="h-[1px] w-8 bg-[#0891b2]/55 motion-reduce:bg-cyan-300/65" />
                <span className="text-[11px] sm:text-[11.5px] lg:text-[12.5px] font-semibold uppercase tracking-[0.22em] text-[#0f345b]/78 motion-reduce:text-cyan-100/90">
                  {stage.eyebrow}
                </span>
              </div>

              <h3 className="mt-2.5 text-[27px] sm:text-[34px] md:text-[36px] lg:text-[44px] xl:text-[48px] font-semibold tracking-[-0.025em] leading-[1.08] text-[#0b223b] motion-reduce:text-white">
                {stage.headlineLead}{" "}
                <span
                  className={`${bodoniModa.className} italic font-normal text-[#0e678c] motion-reduce:text-[#c8f4ff]`}
                >
                  {stage.headlineAccent}
                </span>
              </h3>

              <p className="mt-2 text-[14.5px] sm:text-[15.5px] lg:text-[17px] leading-[1.55] text-[#1d3b5c]/88 motion-reduce:text-white/84">
                {stage.description}
              </p>
            </article>
          ))}
        </div>

        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-center text-[11px] sm:text-[11.5px] uppercase tracking-[0.24em] text-white/90 drop-shadow-[0_1px_6px_rgba(12,35,60,0.45)] motion-reduce:hidden">
          Scroll to rotate 3D study
        </p>
      </div>
    </section>
  );
}
