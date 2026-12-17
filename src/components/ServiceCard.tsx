"use client";

import React from "react";
import Image from "next/image";
import { scrollToSection } from "./SmoothScroll";
import type { DentalServiceItem, ServiceIconKey } from "@/data/services";

function ServiceIcon({ name }: { name: ServiceIconKey }) {
  switch (name) {
    case "shield-check":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5" aria-hidden="true">
          <path d="M12 3l6.5 2.8v5.6c0 4.5-2.8 8.2-6.5 9.6-3.7-1.4-6.5-5.1-6.5-9.6V5.8L12 3Z" />
          <path d="m9.2 12.2 1.9 1.9 3.8-4" />
        </svg>
      );
    case "sparkles":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5" aria-hidden="true">
          <path d="M12 3l1.7 4.6L18 9.3l-4.3 1.7L12 15.6l-1.7-4.6L6 9.3l4.3-1.7L12 3Z" />
          <path d="M18.5 15.5l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z" />
        </svg>
      );
    case "implant":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5" aria-hidden="true">
          <path d="M8.5 4.5c1-.7 2.2-.3 3.5-.3s2.5-.4 3.5.3c1.3.9 1.5 3.1.8 5-.5 1.3-1.4 2-4.3 2s-3.8-.7-4.3-2c-.7-1.9-.5-4.1.8-5Z" />
          <path d="M9.5 14h5M9.8 17h4.4M10.4 20h3.2" />
        </svg>
      );
    case "sun":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "aligner":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5" aria-hidden="true">
          <path d="M5 14c0-4.2 3.1-7.5 7-7.5s7 3.3 7 7.5" />
          <path d="M7.5 14.5c0-2.7 2-4.8 4.5-4.8s4.5 2.1 4.5 4.8" />
          <path d="M5 14c0 1.4.8 2.5 2 2.5s1.8-.9 2.2-2M19 14c0 1.4-.8 2.5-2 2.5s-1.8-.9-2.2-2" />
        </svg>
      );
    case "root-care":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5" aria-hidden="true">
          <path d="M7.5 5.2C8.8 4.3 10.4 5 12 5s3.2-.7 4.5.2c1.7 1.2 2 4.3.8 7.2-.8 1.9-1.3 5.7-2.6 5.9-1.1.2-1.5-3.2-2.7-3.2s-1.6 3.4-2.7 3.2c-1.3-.2-1.8-4-2.6-5.9-1.2-2.9-.9-6 .8-7.2Z" />
          <path d="M12 8.5v4.5" />
        </svg>
      );
  }
}

interface ServiceCardProps {
  service: DentalServiceItem;
  indexLabel?: string;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
}

export function ServiceCard({
  service,
  indexLabel,
  isExpanded,
  onToggleExpand,
}: ServiceCardProps) {
  return (
    <div data-service-card className="h-full">
      <article
        id={`service-${service.id}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-white/22 bg-white/11 backdrop-blur-lg shadow-[0_22px_52px_rgba(8,28,50,0.28),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200/55 hover:bg-white/15 hover:shadow-[0_26px_62px_rgba(34,211,238,0.2)]"
      >
        {/* Top Media */}
        <div className="relative h-[172px] sm:h-[215px] lg:h-auto lg:aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#133658]">
          <Image
            src={service.imageSrc}
            alt={service.imageAlt}
            width={960}
            height={600}
            loading="eager"
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 420px, 460px"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e2d4b]/80 via-[#103252]/14 to-transparent"
          />

          {/* Top Left: Index + Category Pill */}
          <div className="absolute left-4 top-4 flex items-center gap-2">
            {indexLabel && (
              <span className="rounded-full border border-cyan-200/40 bg-[#0d2a47]/80 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.12em] text-cyan-200 backdrop-blur-md">
                {indexLabel}
              </span>
            )}
            <span className="rounded-full border border-white/25 bg-[#0f2f4f]/65 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.14em] text-cyan-100 backdrop-blur-md">
              {service.category}
            </span>
          </div>

          {/* Icon Badge */}
          <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-200/35 bg-[#0f2f4f]/72 text-cyan-100 backdrop-blur-md shadow-[0_6px_18px_rgba(6,22,40,0.3)] transition-colors duration-300 group-hover:border-cyan-200/65 group-hover:text-white">
            <ServiceIcon name={service.icon} />
          </span>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-4 sm:p-5 lg:p-6">
          <h3 className="text-[18px] sm:text-[19.5px] lg:text-[20px] font-semibold tracking-[-0.015em] text-white">
            {service.title}
          </h3>

          <p className="mt-1.5 sm:mt-2 text-[13px] sm:text-[14px] leading-[1.55] sm:leading-[1.6] text-white/84">
            {service.description}
          </p>

          {/* Inline expandable clinical note */}
          <div
            className={`overflow-hidden transition-all duration-300 ${
              isExpanded ? "mt-3.5 max-h-36 opacity-100" : "max-h-0 opacity-0"
            }`}
          >
            <div className="rounded-xl border border-cyan-200/25 bg-[#0f2f4f]/62 p-3 text-[12.5px] leading-[1.55] text-cyan-50/92">
              <p>{service.clinicalFocus}</p>
            </div>
          </div>

          <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-white/12">
            <a
              href={`#service-${service.id}`}
              aria-expanded={isExpanded}
              onClick={(e) => {
                e.preventDefault();
                onToggleExpand(service.id);
              }}
              className="group/link inline-flex items-center gap-1.5 text-[13px] font-medium text-cyan-100 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80 rounded"
            >
              <span>{isExpanded ? "Show Less" : "Clinical Focus"}</span>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  isExpanded
                    ? "rotate-90"
                    : "group-hover/link:translate-x-0.5"
                }`}
                aria-hidden="true"
              >
                <path d="M3.5 8h9" />
                <path d="m8.5 3.5 4.5 4.5-4.5 4.5" />
              </svg>
            </a>

            <a
              href="#appointment"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("appointment");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/22 bg-white/12 px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-sm transition-all duration-200 hover:border-cyan-200/50 hover:bg-cyan-300/20"
            >
              <span>Book Visit</span>
            </a>
          </div>
        </div>
      </article>
    </div>
  );
}
