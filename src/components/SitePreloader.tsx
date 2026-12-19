"use client";

import React, { useEffect, useRef, useState } from "react";
import { setSmoothScrollLocked } from "./SmoothScroll";

interface ToothParticle {
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
  dx: number;
  dy: number;
  dz: number;
  size: number;
  baseAlpha: number;
  paletteIndex: 0 | 1 | 2 | 3;
  phaseOffset: number;
  staggerDelay: number;
  isAmbient: boolean;
  isRim: boolean;
}

const FAILSAFE_TIMEOUT_MS = 3800;

// Anatomical molar silhouette control points (right half clockwise; mirrored for left half)
const RIGHT_HALF_OUTLINE: Array<[number, number]> = [
  [0.0, -0.82],   // Center occlusal saddle dip
  [0.16, -0.92],  // Inner right cusp slope
  [0.35, -0.97],  // Right cusp peak
  [0.52, -0.86],  // Upper right crown shoulder
  [0.62, -0.60],  // Widest crown cheek
  [0.58, -0.25],  // Mid-crown taper
  [0.48, 0.08],   // Cervical neck waist
  [0.44, 0.44],   // Outer root upper flank
  [0.39, 0.78],   // Outer root lower curve
  [0.33, 0.94],   // Right root outer tip
  [0.26, 0.98],   // Right root apex
  [0.19, 0.93],   // Right root inner tip
  [0.14, 0.63],   // Right root inner wall
  [0.06, 0.36],   // Furcation arch slope
  [0.0, 0.31],    // Center root furcation apex
];

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Evaluates a closed Catmull-Rom spline through the mirrored molar control points
 * to produce a C1-smooth, high-precision 2D molar outline.
 */
function buildSmoothMolarPolygon(samplesPerSegment = 6): Array<[number, number]> {
  const fullControl: Array<[number, number]> = [...RIGHT_HALF_OUTLINE];
  // Mirror left half excluding shared center top [0] and shared center furcation [last]
  for (let i = RIGHT_HALF_OUTLINE.length - 2; i >= 1; i--) {
    const [x, y] = RIGHT_HALF_OUTLINE[i];
    fullControl.push([-x, y]);
  }

  const n = fullControl.length;
  const poly: Array<[number, number]> = [];

  for (let i = 0; i < n; i++) {
    const p0 = fullControl[(i - 1 + n) % n];
    const p1 = fullControl[i];
    const p2 = fullControl[(i + 1) % n];
    const p3 = fullControl[(i + 2) % n];

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;

      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);

      poly.push([x, y]);
    }
  }

  return poly;
}

function isPointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distanceToPerimeter(x: number, y: number, poly: Array<[number, number]>): number {
  let minDistSq = Infinity;
  for (let i = 0; i < poly.length; i += 2) {
    const dx = x - poly[i][0];
    const dy = y - poly[i][1];
    const dSq = dx * dx + dy * dy;
    if (dSq < minDistSq) minDistSq = dSq;
  }
  return Math.sqrt(minDistSq);
}

/**
 * Generates crisp pinpoint glowing particles forming a volumetric 3D human molar
 * with bright luminous rim definition + delicate interior depth + ambient dust.
 */
function generateMolarParticles(
  toothCount: number,
  ambientCount: number
): ToothParticle[] {
  const rand = createSeededRandom(7331);
  const particles: ToothParticle[] = [];
  const poly = buildSmoothMolarPolygon(5); // ~140 smooth outline points

  const rimCount = Math.round(toothCount * 0.34);
  const interiorCount = toothCount - rimCount;

  const pushParticle = (
    tx: number,
    ty: number,
    tz: number,
    size: number,
    baseAlpha: number,
    paletteIndex: 0 | 1 | 2 | 3,
    isAmbient = false,
    isRim = false
  ) => {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const spreadRadius = isAmbient ? 1.5 + rand() * 1.6 : 1.7 + rand() * 2.1;

    const sx = spreadRadius * Math.sin(phi) * Math.cos(theta) * 1.3;
    const sy = spreadRadius * Math.cos(phi) * 1.1;
    const sz = spreadRadius * Math.sin(phi) * Math.sin(theta) * 1.1;

    const len = Math.hypot(tx, ty, tz) || 1;
    const dirX = (tx / len) * 0.72 + (rand() - 0.5) * 0.85;
    const dirY = (ty / len) * 0.72 + (rand() - 0.5) * 0.85;
    const dirZ = (tz / len) * 0.72 + (rand() - 0.5) * 0.85;
    const dLen = Math.hypot(dirX, dirY, dirZ) || 1;
    const speed = 1.7 + rand() * 2.1;

    particles.push({
      sx,
      sy,
      sz,
      tx,
      ty,
      tz,
      dx: (dirX / dLen) * speed,
      dy: (dirY / dLen) * speed,
      dz: (dirZ / dLen) * speed,
      size,
      baseAlpha,
      paletteIndex,
      phaseOffset: rand() * Math.PI * 2,
      staggerDelay: rand() * 0.22,
      isAmbient,
      isRim,
    });
  };

  // 1. High-density luminous rim contour (gives unmistakable crisp glowing tooth border)
  for (let i = 0; i < rimCount; i++) {
    const t = i / rimCount;
    const idxFloat = t * poly.length;
    const idx0 = Math.floor(idxFloat) % poly.length;
    const idx1 = (idx0 + 1) % poly.length;
    const frac = idxFloat - Math.floor(idxFloat);

    const bx = poly[idx0][0] + (poly[idx1][0] - poly[idx0][0]) * frac;
    const by = poly[idx0][1] + (poly[idx1][1] - poly[idx0][1]) * frac;

    // Tiny micro-jitter tightly along rim + subtle z curvature
    const jitter = (rand() - 0.5) * 0.028;
    const x = bx * (1 - Math.abs(jitter)) + jitter * 0.4;
    const y = by + (rand() - 0.5) * 0.02;
    const z = (rand() - 0.5) * 0.14;

    const paletteIndex: 0 | 1 | 2 | 3 = rand() < 0.45 ? 0 : rand() < 0.82 ? 1 : 2;
    pushParticle(
      x,
      y,
      z,
      1.2 + rand() * 1.15,
      0.84 + rand() * 0.16,
      paletteIndex,
      false,
      true
    );
  }

  // 2. Volumetric 3D enamel + root interior surface cloud
  let placed = 0;
  let attempts = 0;
  while (placed < interiorCount && attempts < interiorCount * 12) {
    attempts++;
    const x = (rand() - 0.5) * 1.3;
    const y = -1.0 + rand() * 2.02;
    if (!isPointInPolygon(x, y, poly)) continue;

    const distRim = distanceToPerimeter(x, y, poly);
    // Max expected half-thickness at crown vs roots
    const maxThickness = y < 0.15 ? 0.38 : 0.18;
    const normalizedDepth = Math.min(1, distRim / (y < 0.15 ? 0.42 : 0.16));
    const domeZ = maxThickness * Math.sqrt(Math.max(0.03, 1 - Math.pow(1 - normalizedDepth, 2)));

    // Place particles predominantly on curved 3D front & back enamel shells
    const sign = rand() < 0.5 ? 1 : -1;
    const shellBias = 0.72 + rand() * 0.28;
    const z = sign * domeZ * shellBias;

    // Slight occlusal crown brightness near top cusp curves
    const isBrightSpot = rand() < 0.22 || distRim < 0.06;
    const paletteIndex: 0 | 1 | 2 | 3 = isBrightSpot
      ? rand() < 0.5
        ? 0
        : 1
      : rand() < 0.55
      ? 2
      : 3;

    pushParticle(
      x,
      y,
      z,
      1.05 + rand() * 1.35,
      0.56 + rand() * 0.38,
      paletteIndex,
      false,
      false
    );
    placed++;
  }

  // 3. Scattered tiny ambient particles floating around the tooth & above the floor glow
  for (let i = 0; i < ambientCount; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 0.74 + rand() * 0.85;
    const x = radius * Math.cos(angle);
    const y = -0.95 + rand() * 2.18;
    const z = (rand() - 0.5) * 0.9;
    pushParticle(
      x,
      y,
      z,
      0.95 + rand() * 1.25,
      0.34 + rand() * 0.46,
      rand() < 0.5 ? 1 : 2,
      true,
      false
    );
  }

  return particles;
}

/**
 * Tight pinpoint glow sprites: razor-sharp bright center dot + crisp neon halo.
 */
function createPinpointGlowSprites(): HTMLCanvasElement[] {
  const palettes: Array<[string, string, string]> = [
    // 0: Electric white-cyan pinpoint
    ["rgba(255,255,255,1)", "rgba(125,249,255,0.82)", "rgba(0,212,255,0)"],
    // 1: Neon cyan
    ["rgba(210,252,255,1)", "rgba(0,224,255,0.72)", "rgba(0,168,255,0)"],
    // 2: Sky electric blue
    ["rgba(165,236,255,0.95)", "rgba(32,168,255,0.62)", "rgba(10,104,220,0)"],
    // 3: Deep cobalt blue interior depth dot
    ["rgba(130,212,255,0.85)", "rgba(18,120,240,0.48)", "rgba(8,64,168,0)"],
  ];

  return palettes.map(([c0, c1, c2]) => {
    const size = 28;
    const offscreen = document.createElement("canvas");
    offscreen.width = size;
    offscreen.height = size;
    const ctx = offscreen.getContext("2d");
    if (ctx) {
      const half = size / 2;
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, c0);
      grad.addColorStop(0.2, c1);
      grad.addColorStop(0.45, c2);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    return offscreen;
  });
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutSine(t: number) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export function SitePreloader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"loading" | "exiting" | "done">("loading");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const vw = window.innerWidth;
    const cores =
      typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 4 : 4;
    const isLowPower = vw < 640 || cores <= 4;
    const toothParticleCount =
      vw >= 1024 && !isLowPower ? 2100 : vw >= 640 ? 1500 : 1150;
    const ambientCount = vw >= 1024 ? 65 : 36;

    const particles = generateMolarParticles(toothParticleCount, ambientCount);
    const sprites = createPinpointGlowSprites();

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, isLowPower ? 1.5 : 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });

    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    setSmoothScrollLocked(true);

    let cancelled = false;
    let rafId = 0;
    let unmountTimer: ReturnType<typeof setTimeout> | null = null;
    let failsafeTimer: ReturnType<typeof setTimeout> | null = null;

    let assetsReady = false;
    let disperseStartedAt: number | null = null;
    const startTime = performance.now();
    const assemblyDurationMs = prefersReducedMotion ? 0 : 950;
    const formedShowcaseMinMs = prefersReducedMotion ? 0 : 1550; // Brief clear 3D rotation once assembled
    const disperseDurationMs = prefersReducedMotion ? 240 : 580;

    const startDisperse = (now: number) => {
      if (cancelled || disperseStartedAt !== null) return;
      disperseStartedAt = now;
      setPhase("exiting");
      window.dispatchEvent(new CustomEvent("suhaas:preloader-exit"));

      document.documentElement.style.overflow = previousHtmlOverflow;
      setSmoothScrollLocked(false);

      unmountTimer = setTimeout(() => {
        if (!cancelled) {
          setPhase("done");
        }
      }, disperseDurationMs);
    };

    const checkCriticalAssets = async () => {
      const heroImageReady = new Promise<void>((resolve) => {
        const inspectImg = () => {
          const heroImg = document.querySelector<HTMLImageElement>(
            'img[src*="molar-tooth"]'
          );
          if (!heroImg || heroImg.complete) {
            resolve();
            return;
          }
          const done = () => {
            heroImg.removeEventListener("load", done);
            heroImg.removeEventListener("error", done);
            resolve();
          };
          heroImg.addEventListener("load", done, { once: true });
          heroImg.addEventListener("error", done, { once: true });
        };

        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", inspectImg, {
            once: true,
          });
        } else {
          inspectImg();
        }
      });

      const fontsReady =
        document.fonts && document.fonts.ready
          ? document.fonts.ready.catch(() => undefined)
          : Promise.resolve();

      await Promise.all([heroImageReady, fontsReady]);
      assetsReady = true;
      if (prefersReducedMotion) {
        startDisperse(performance.now());
      }
    };

    const drawFrame = (now: number) => {
      if (cancelled) return;

      const elapsed = now - startTime;
      const baseAssembly =
        assemblyDurationMs === 0
          ? 1
          : Math.min(1, elapsed / assemblyDurationMs);

      if (
        assetsReady &&
        elapsed >= formedShowcaseMinMs &&
        disperseStartedAt === null
      ) {
        startDisperse(now);
      }

      const disperseProgress =
        disperseStartedAt === null
          ? 0
          : Math.min(1, (now - disperseStartedAt) / disperseDurationMs);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isCompact = width < 640;
      const centerX = width * 0.5;
      const centerY = height * (isCompact ? 0.41 : 0.42);
      const scale = Math.min(
        width * (isCompact ? 0.29 : 0.155),
        height * 0.21,
        182
      );

      // Floor cyan reflection puddle right beneath the twin roots
      const floorVisibility = Math.pow(baseAssembly, 1.4) * (1 - disperseProgress);
      if (floorVisibility > 0.02) {
        const floorY = centerY + scale * 1.15;
        const floorRx = scale * 0.68;
        const floorRy = scale * 0.12;
        ctx.save();
        ctx.translate(centerX, floorY);
        ctx.scale(1, floorRy / floorRx);
        const floorGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, floorRx);
        floorGrad.addColorStop(0, `rgba(0, 235, 255, ${0.72 * floorVisibility})`);
        floorGrad.addColorStop(0.28, `rgba(0, 175, 255, ${0.38 * floorVisibility})`);
        floorGrad.addColorStop(0.65, `rgba(10, 95, 210, ${0.12 * floorVisibility})`);
        floorGrad.addColorStop(1, "rgba(0, 80, 180, 0)");
        ctx.fillStyle = floorGrad;
        ctx.beginPath();
        ctx.arc(0, 0, floorRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Gentle 3D Y-axis sway + continuous slow showcase rotation keeping front tooth unmistakable
      const rotY = prefersReducedMotion
        ? 0.12
        : Math.sin((elapsed - assemblyDurationMs) * 0.0014) * 0.36;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const tiltX = 0.08;
      const cosT = Math.cos(tiltX);
      const sinT = Math.sin(tiltX);
      const cameraDist = 4.6;

      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        const localProgress =
          assemblyDurationMs === 0
            ? 1
            : Math.min(
                1,
                Math.max(
                  0,
                  (baseAssembly - p.staggerDelay * 0.6) /
                    (1 - p.staggerDelay * 0.6)
                )
              );
        const eased = easeOutCubic(localProgress);

        const driftAmp = p.isAmbient ? 0.075 : 0.14 * (1 - eased) + 0.004;
        const driftX = prefersReducedMotion
          ? 0
          : Math.sin(elapsed * 0.0012 + p.phaseOffset) * driftAmp;
        const driftY = prefersReducedMotion
          ? 0
          : Math.cos(elapsed * 0.0014 + p.phaseOffset * 1.25) * driftAmp;

        let x = p.sx + (p.tx - p.sx) * eased + driftX;
        let y = p.sy + (p.ty - p.sy) * eased + driftY;
        let z = p.sz + (p.tz - p.sz) * eased;

        if (disperseProgress > 0) {
          const dispEase = easeInOutSine(disperseProgress);
          x += p.dx * dispEase;
          y += p.dy * dispEase;
          z += p.dz * dispEase;
        }

        const rx = x * cosR - z * sinR;
        const rz0 = x * sinR + z * cosR;
        const ry = y * cosT - rz0 * sinT;
        const rz = y * sinT + rz0 * cosT;

        const perspective = cameraDist / Math.max(1.2, cameraDist - rz);
        const screenX = centerX + rx * scale * perspective;
        const screenY = centerY + ry * scale * perspective;

        const shimmer = prefersReducedMotion
          ? 1
          : 0.78 + 0.22 * Math.sin(elapsed * 0.004 + p.phaseOffset);
        const depthAlpha = p.isRim
          ? 1
          : Math.max(0.35, Math.min(1.05, (rz + 1.15) * 0.62));
        const fadeOut = 1 - Math.pow(disperseProgress, 0.85);
        const alpha = Math.min(1, p.baseAlpha * shimmer * depthAlpha * fadeOut);

        if (alpha <= 0.015) continue;

        // Sharp pinpoint sprite draw size so dots stay individual and crystal clear
        const drawSize =
          p.size * perspective * (isCompact ? 3.1 : 3.45) * (1 + disperseProgress * 0.25);

        ctx.globalAlpha = alpha;
        ctx.drawImage(
          sprites[p.paletteIndex],
          screenX - drawSize * 0.5,
          screenY - drawSize * 0.5,
          drawSize,
          drawSize
        );
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      if (!prefersReducedMotion && disperseProgress < 1) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    void checkCriticalAssets();

    if (prefersReducedMotion) {
      drawFrame(performance.now());
      failsafeTimer = setTimeout(() => {
        assetsReady = true;
        startDisperse(performance.now());
      }, FAILSAFE_TIMEOUT_MS);
    } else {
      rafId = requestAnimationFrame(drawFrame);
      failsafeTimer = setTimeout(() => {
        assetsReady = true;
        startDisperse(performance.now());
      }, FAILSAFE_TIMEOUT_MS);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (unmountTimer) clearTimeout(unmountTimer);
      if (failsafeTimer) clearTimeout(failsafeTimer);
      window.removeEventListener("resize", resizeCanvas);
      canvas.width = 0;
      canvas.height = 0;
      sprites.forEach((s) => {
        s.width = 0;
        s.height = 0;
      });
      document.documentElement.style.overflow = previousHtmlOverflow;
      setSmoothScrollLocked(false);
    };
  }, []);

  if (phase === "done") return null;

  const isExiting = phase === "exiting";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Suhaas Dental Care"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-end overflow-hidden bg-[radial-gradient(ellipse_80%_70%_at_50%_42%,#042750_0%,#021836_48%,#010c1e_100%)] pb-14 sm:pb-16 lg:pb-20 px-6 text-center transition-opacity delay-150 duration-[520ms] ease-out motion-reduce:delay-0 motion-reduce:duration-200 ${
        isExiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle deep-navy/cyan studio halo framing the 3D particle tooth */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-[42%] h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(0,210,255,0.16)_0%,rgba(14,116,220,0.06)_48%,transparent_72%)] blur-2xl" />
      </div>

      {/* Interactive 3D Particle Molar Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Brand Title & Preparing Subtitle cleanly anchored below tooth & floor glow */}
      <div
        className={`relative z-10 flex flex-col items-center transition-all duration-300 ease-out ${
          isExiting ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <p className="text-[15px] sm:text-[17px] font-semibold uppercase tracking-[0.28em] text-white drop-shadow-[0_2px_16px_rgba(34,211,238,0.4)]">
          SUHAAS DENTAL CARE
        </p>

        <p className="mt-2.5 text-[13px] sm:text-[14.5px] font-normal tracking-[0.04em] text-cyan-100/86">
          Preparing Your Smile Experience...
        </p>
      </div>
    </div>
  );
}
