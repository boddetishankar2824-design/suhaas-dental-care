import { CLINIC_TIME_SESSIONS, TREATMENT_OPTIONS } from "@/data/appointment";

export const CLINIC_TIMEZONE = "Asia/Kolkata";

export const ALLOWED_TREATMENTS = new Set<string>(
  TREATMENT_OPTIONS.map((item) => item.label)
);

export const ALLOWED_TIME_SLOTS = new Map<string, number>(
  CLINIC_TIME_SESSIONS.flatMap((session) =>
    session.slots.map((slot) => [slot.label, slot.minutesFromMidnight] as const)
  )
);

export function getClinicCurrentDateTime(): {
  isoDate: string;
  minutesFromMidnight: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(new Date());
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    lookup[part.type] = part.value;
  }

  const isoDate = `${lookup.year}-${lookup.month}-${lookup.day}`;
  const hour = Number(lookup.hour ?? "0");
  const minute = Number(lookup.minute ?? "0");
  return {
    isoDate,
    minutesFromMidnight: hour * 60 + minute,
  };
}

export function normalizeEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase();
}

export function escapeSqlLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export function parseValidIsoDate(rawDate: string): {
  valid: boolean;
  isSunday: boolean;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return { valid: false, isSunday: false };
  }

  const [year, month, day] = rawDate.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return { valid: false, isSunday: false };
  }

  return {
    valid: true,
    isSunday: utcDate.getUTCDay() === 0,
  };
}
