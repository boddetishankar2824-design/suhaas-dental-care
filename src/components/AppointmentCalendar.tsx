"use client";

import React, { useState, useSyncExternalStore } from "react";

interface AppointmentCalendarProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (isoDate: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const emptySubscribe = () => () => {};

function useHasMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function AppointmentCalendar({
  selectedDate,
  onSelectDate,
}: AppointmentCalendarProps) {
  const mounted = useHasMounted();
  const [monthOffset, setMonthOffset] = useState<number>(0);

  if (!mounted) {
    return (
      <div className="h-[340px] w-full rounded-2xl border border-white/18 bg-[#0f2f4f]/50 animate-pulse" />
    );
  }

  const now = new Date();
  const today = {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
  };

  const viewDate = new Date(today.year, today.month + monthOffset, 1);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const canGoPrev = monthOffset > 0;

  const monthHeading = viewDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const cells: Array<{ day: number | null }> = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push({ day: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d });
  }

  return (
    <div className="rounded-2xl border border-white/20 bg-[#0f2f4f]/58 p-4 sm:p-5 backdrop-blur-md">
      {/* Month Navigation Header */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/14">
        <button
          type="button"
          onClick={() => canGoPrev && setMonthOffset((m) => Math.max(0, m - 1))}
          disabled={!canGoPrev}
          aria-label="Previous month"
          className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
            canGoPrev
              ? "cursor-pointer border-white/22 bg-white/10 text-white hover:bg-white/20"
              : "cursor-not-allowed border-white/10 bg-white/5 text-white/30"
          }`}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="m10 12-4-4 4-4" />
          </svg>
        </button>

        <h3 className="text-[15.5px] sm:text-[16.5px] font-semibold tracking-[-0.01em] text-white">
          {monthHeading}
        </h3>

        <button
          type="button"
          onClick={() => setMonthOffset((m) => m + 1)}
          aria-label="Next month"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/22 bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="m6 4 4 4-4 4" />
          </svg>
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((dayName, idx) => (
          <div
            key={dayName}
            className={`py-1 text-[11px] font-medium uppercase tracking-[0.12em] ${
              idx === 0 ? "text-rose-200/75" : "text-cyan-100/80"
            }`}
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Calendar Day Cells */}
      <div className="mt-2 grid grid-cols-7 gap-1.5">
        {cells.map((cell, index) => {
          if (cell.day === null) {
            return <div key={`empty-${index}`} className="h-10 sm:h-11" />;
          }

          const dayNum = cell.day;
          const iso = toIsoDate(year, month, dayNum);
          const dateObj = new Date(year, month, dayNum);
          const isSunday = dateObj.getDay() === 0;

          const isPast =
            year < today.year ||
            (year === today.year && month < today.month) ||
            (year === today.year && month === today.month && dayNum < today.day);

          const isToday =
            year === today.year && month === today.month && dayNum === today.day;

          const isDisabled = isPast || isSunday;
          const isSelected = selectedDate === iso && !isDisabled;

          const accessibleLabel = dateObj.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          });

          return (
            <button
              key={iso}
              type="button"
              disabled={isDisabled}
              aria-pressed={isSelected}
              aria-label={
                isSunday
                  ? `${accessibleLabel} (Closed on Sundays)`
                  : isPast
                  ? `${accessibleLabel} (Past date unavailable)`
                  : accessibleLabel
              }
              onClick={() => onSelectDate(iso)}
              className={`relative flex h-10 sm:h-11 items-center justify-center rounded-xl text-[13.5px] font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${
                isSelected
                  ? "bg-white text-[#103354] font-semibold shadow-[0_8px_20px_rgba(165,243,252,0.35)] scale-[1.03]"
                  : isSunday
                  ? "cursor-not-allowed bg-white/[0.03] text-rose-200/35 line-through"
                  : isPast
                  ? "cursor-not-allowed text-white/25"
                  : isToday
                  ? "cursor-pointer border border-cyan-200/55 bg-cyan-300/18 text-white hover:bg-cyan-300/30"
                  : "cursor-pointer border border-transparent bg-white/[0.07] text-white/90 hover:border-cyan-200/40 hover:bg-white/18"
              }`}
            >
              <span>{dayNum}</span>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-3 text-[11.5px] text-white/75">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-cyan-200/70 bg-cyan-300/30" />
            Today
          </span>
        </div>
        <span className="text-rose-200/80">Sundays: Closed</span>
      </div>
    </div>
  );
}
