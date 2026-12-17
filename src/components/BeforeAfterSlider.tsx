"use client";

import React, { useCallback, useRef, useState } from "react";
import Image from "next/image";

export interface ComparisonSlide {
  id: string;
  label: string;
  beforeSrc: string;
  beforeAlt: string;
  afterSrc: string;
  afterAlt: string;
}

interface BeforeAfterSliderProps {
  beforeSrc?: string;
  beforeAlt?: string;
  afterSrc?: string;
  afterAlt?: string;
  label?: string;
  slides?: ComparisonSlide[];
  activeIndex?: number;
  initialPosition?: number;
  sizes?: string;
  aspectClassName?: string;
}

export function BeforeAfterSlider({
  beforeSrc,
  beforeAlt,
  afterSrc,
  afterAlt,
  label = "Smile comparison",
  slides,
  activeIndex = 0,
  initialPosition = 50,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw",
  aspectClassName = "aspect-[4/3]",
}: BeforeAfterSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);

  const resolvedSlides: ComparisonSlide[] =
    slides && slides.length > 0
      ? slides
      : [
          {
            id: "single",
            label,
            beforeSrc: beforeSrc ?? "",
            beforeAlt: beforeAlt ?? `${label} before preview`,
            afterSrc: afterSrc ?? "",
            afterAlt: afterAlt ?? `${label} after preview`,
          },
        ];

  const safeActiveIndex = Math.min(
    Math.max(0, activeIndex),
    resolvedSlides.length - 1
  );
  const currentLabel = resolvedSlides[safeActiveIndex]?.label ?? label;

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.min(96, Math.max(4, raw));
    setPosition(clamped);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 4;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPosition((prev) => Math.max(4, prev - step));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPosition((prev) => Math.min(96, prev + step));
    } else if (e.key === "Home") {
      e.preventDefault();
      setPosition(4);
    } else if (e.key === "End") {
      e.preventDefault();
      setPosition(96);
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`group/slider relative ${aspectClassName} w-full shrink-0 overflow-hidden bg-[#103252] select-none touch-pan-y cursor-ew-resize`}
    >
      {/* Base Layer Stack: AFTER */}
      {resolvedSlides.map((slide, idx) => {
        const isCurrent = idx === safeActiveIndex;
        return (
          <div
            key={`after-${slide.id}`}
            aria-hidden={!isCurrent}
            className={`absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
              isCurrent ? "opacity-100 z-[2]" : "opacity-0 z-[1]"
            }`}
          >
            <Image
              src={slide.afterSrc}
              alt={slide.afterAlt}
              fill
              loading="eager"
              sizes={sizes}
              draggable={false}
              className="object-cover pointer-events-none select-none"
            />
          </div>
        );
      })}

      {/* Clipped Layer Stack: BEFORE */}
      <div
        aria-hidden="true"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        className="absolute inset-0 z-10 pointer-events-none"
      >
        {resolvedSlides.map((slide, idx) => {
          const isCurrent = idx === safeActiveIndex;
          return (
            <div
              key={`before-${slide.id}`}
              className={`absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                isCurrent ? "opacity-100 z-[2]" : "opacity-0 z-[1]"
              }`}
            >
              <Image
                src={slide.beforeSrc}
                alt={slide.beforeAlt}
                fill
                loading="eager"
                sizes={sizes}
                draggable={false}
                className="object-cover pointer-events-none select-none"
              />
            </div>
          );
        })}
      </div>

      {/* Subtle top/bottom vignette for badge contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0b233c]/60 via-transparent to-[#0b233c]/35"
      />

      {/* Before / After Corner Labels */}
      <span className="pointer-events-none absolute left-3.5 top-3.5 z-20 rounded-full border border-white/25 bg-[#0c2640]/75 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/92 backdrop-blur-md">
        Before
      </span>
      <span className="pointer-events-none absolute right-3.5 top-3.5 z-20 rounded-full border border-cyan-200/35 bg-[#0c2640]/75 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-cyan-100 backdrop-blur-md">
        After
      </span>

      {/* Interactive Vertical Divider + Drag Handle (touch-none so finger drag works cleanly on mobile) */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${currentLabel} before and after comparison slider`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        onKeyDown={handleKeyDown}
        style={{ left: `${position}%` }}
        className="absolute inset-y-0 z-30 -translate-x-1/2 px-3 flex items-center justify-center touch-none cursor-ew-resize focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
      >
        {/* Glowing Cyan Divider Line */}
        <div
          aria-hidden="true"
          className="h-full w-[2px] bg-gradient-to-b from-cyan-200/75 via-white to-cyan-200/75 shadow-[0_0_12px_rgba(103,232,249,0.85)]"
        />

        {/* Circular Tactile Drag Knob */}
        <div
          aria-hidden="true"
          className={`absolute flex h-10 w-10 items-center justify-center rounded-full border border-white/75 bg-[#103354]/92 text-white shadow-[0_6px_20px_rgba(6,22,40,0.45),0_0_16px_rgba(103,232,249,0.45)] backdrop-blur-md transition-transform duration-150 ${
            isDragging ? "scale-110 border-cyan-200" : "group-hover/slider:scale-105"
          }`}
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M7.5 6.5 4 10l3.5 3.5" />
            <path d="M12.5 6.5 16 10l-3.5 3.5" />
          </svg>
        </div>
      </div>
    </div>
  );
}