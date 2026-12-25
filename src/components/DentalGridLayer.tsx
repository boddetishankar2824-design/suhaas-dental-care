import React from "react";

interface DentalGridLayerProps {
  className?: string;
}

/**
 * Reusable signature Suhaas Dental Care 44px cyan architectural grid overlay.
 * Always mounted inside decorative aria-hidden backdrop layers behind z-10 content.
 */
export function DentalGridLayer({ className = "" }: DentalGridLayerProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 dental-grid-pattern ${className}`}
    />
  );
}
