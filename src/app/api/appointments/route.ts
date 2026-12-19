import { NextRequest, NextResponse } from "next/server";
import {
  CLINIC_TIME_SESSIONS,
  DOCTOR_PROFILE,
  TREATMENT_OPTIONS,
} from "@/data/appointment";
import {
  getSupabaseAdminClient,
  getSupabaseAdminConfigStatus,
} from "@/lib/supabase-admin";

export const maxDuration = 30;

const MAX_REQUEST_BYTES = 16 * 1024;
const MAX_FULL_NAME_CHARS = 100;
const MAX_PHONE_CHARS = 30;
const MAX_EMAIL_CHARS = 160;
const MAX_NOTES_CHARS = 1000;
const CLINIC_TIMEZONE = "Asia/Kolkata";

// Best-effort per-instance burst throttle; production multi-instance limits on
// Vercel should also use persistent distributed rate limiting (e.g., Upstash/WAF).
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 8;
const ipSubmissionLog = new Map<string, number[]>();

const ALLOWED_TREATMENTS = new Set<string>(
  TREATMENT_OPTIONS.map((item) => item.label)
);

const ALLOWED_TIME_SLOTS = new Map<string, number>(
  CLINIC_TIME_SESSIONS.flatMap((session) =>
    session.slots.map((slot) => [slot.label, slot.minutesFromMidnight] as const)
  )
);

// Per-instance in-flight guard preventing simultaneous double-submits while
// the DB partial unique index enforces cross-instance atomicity.
const inFlightSlotKeys = new Set<string>();

function normalizePhoneNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function duplicateAppointmentResponse() {
  return NextResponse.json(
    {
      success: false,
      code: "DUPLICATE_APPOINTMENT",
      message:
        "You have already submitted an appointment request for this date and time. Please check your existing booking.",
    },
    { status: 409, headers: { "Cache-Control": "no-store" } }
  );
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isBurstLimited(ip: string): boolean {
  if (ip === "unknown") return false;
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const recent = (ipSubmissionLog.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipSubmissionLog.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipSubmissionLog.set(ip, recent);

  if (ipSubmissionLog.size > 500) {
    for (const [key, timestamps] of ipSubmissionLog.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        ipSubmissionLog.delete(key);
      }
    }
  }
  return false;
}

function getClinicCurrentDateTime(): {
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

function parseValidIsoDate(rawDate: string): {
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

export async function POST(request: NextRequest) {
  try {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
        return NextResponse.json(
          { error: "Request payload is too large." },
          { status: 413 }
        );
      }
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
      return NextResponse.json(
        { error: "Request payload is too large." },
        { status: 413 }
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid appointment request payload." },
        { status: 400 }
      );
    }

    const payload = body as Record<string, unknown>;

    // Honeypot check (automated spam bots filling hidden offscreen field)
    if (typeof payload.website === "string" && payload.website.trim().length > 0) {
      return NextResponse.json(
        { error: "Unable to process this submission." },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(request);
    if (isBurstLimited(clientIp)) {
      return NextResponse.json(
        {
          error:
            "Too many appointment requests submitted recently. Please wait a few minutes or call 094923 44288.",
        },
        { status: 429 }
      );
    }

    // 1. Validate full name
    const fullName =
      typeof payload.fullName === "string" ? payload.fullName.trim() : "";
    if (fullName.length < 2 || fullName.length > MAX_FULL_NAME_CHARS) {
      return NextResponse.json(
        {
          error: `Please enter a valid full name (2 to ${MAX_FULL_NAME_CHARS} characters).`,
        },
        { status: 400 }
      );
    }

    // 2. Validate phone
    const rawPhone =
      typeof payload.phone === "string" ? payload.phone.trim() : "";
    const phoneDigits = rawPhone.replace(/\D/g, "");
    if (
      !rawPhone ||
      rawPhone.length > MAX_PHONE_CHARS ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 13
    ) {
      return NextResponse.json(
        { error: "Please enter a valid 10-to-13 digit phone number." },
        { status: 400 }
      );
    }

    // 3. Validate optional email
    const rawEmail =
      typeof payload.email === "string" ? payload.email.trim() : "";
    let cleanEmail: string | null = null;
    if (rawEmail.length > 0) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (rawEmail.length > MAX_EMAIL_CHARS || !emailRegex.test(rawEmail)) {
        return NextResponse.json(
          { error: "Please enter a valid email address or leave it blank." },
          { status: 400 }
        );
      }
      cleanEmail = rawEmail;
    }

    // 4. Validate treatment against exact clinic options
    const treatment =
      typeof payload.treatment === "string" ? payload.treatment.trim() : "";
    if (!ALLOWED_TREATMENTS.has(treatment)) {
      return NextResponse.json(
        { error: "Please select a valid treatment option." },
        { status: 400 }
      );
    }

    // 5. Validate preferred date (strict YYYY-MM-DD, not Sunday, not past in Asia/Kolkata)
    const preferredDate =
      typeof payload.preferredDate === "string"
        ? payload.preferredDate.trim()
        : "";
    const dateCheck = parseValidIsoDate(preferredDate);
    if (!dateCheck.valid) {
      return NextResponse.json(
        { error: "Please choose a valid appointment date." },
        { status: 400 }
      );
    }
    if (dateCheck.isSunday) {
      return NextResponse.json(
        { error: "Suhaas Dental Care is closed on Sundays." },
        { status: 400 }
      );
    }

    const clinicNow = getClinicCurrentDateTime();
    if (preferredDate < clinicNow.isoDate) {
      return NextResponse.json(
        {
          error:
            "Past appointment dates cannot be selected. Please choose an upcoming clinic day.",
        },
        { status: 400 }
      );
    }

    // 6. Validate preferred time against exact 14 CLINIC_TIME_SESSIONS slots
    const preferredTime =
      typeof payload.preferredTime === "string"
        ? payload.preferredTime.trim()
        : "";
    const slotMinutes = ALLOWED_TIME_SLOTS.get(preferredTime);
    if (slotMinutes === undefined) {
      return NextResponse.json(
        { error: "Please select a valid clinic appointment time slot." },
        { status: 400 }
      );
    }

    if (
      preferredDate === clinicNow.isoDate &&
      slotMinutes <= clinicNow.minutesFromMidnight
    ) {
      return NextResponse.json(
        {
          error:
            "The selected time slot has already passed today. Please pick an upcoming time.",
        },
        { status: 400 }
      );
    }

    // 7. Validate optional notes
    const rawNotes =
      typeof payload.notes === "string" ? payload.notes.trim() : "";
    if (rawNotes.length > MAX_NOTES_CHARS) {
      return NextResponse.json(
        {
          error: `Additional notes must be ${MAX_NOTES_CHARS} characters or fewer.`,
        },
        { status: 400 }
      );
    }
    const cleanNotes = rawNotes.length > 0 ? rawNotes : null;

    // 8. Ensure server-only Supabase Secret key is configured (never fake DB writes)
    const adminConfig = getSupabaseAdminConfigStatus();
    if (!adminConfig.configured) {
      return NextResponse.json(
        {
          error:
            "Online appointment booking is not configured yet. Please call Suhaas Dental Care at 094923 44288 or send your request on WhatsApp.",
        },
        { status: 503 }
      );
    }

    const adminClient = getSupabaseAdminClient();

    // 9. Resolve authenticated identity strictly from verified Supabase token (optional for guests)
    let verifiedUserId: string | null = null;
    let verifiedPatientId: string | null = null;

    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
      const accessToken = authHeader.slice(7).trim();
      if (!accessToken) {
        return NextResponse.json(
          { error: "Invalid authorization token." },
          { status: 401 }
        );
      }

      const { data: authData, error: authError } =
        await adminClient.auth.getUser(accessToken);

      if (authError || !authData?.user) {
        return NextResponse.json(
          {
            error:
              "Your session could not be verified. Please sign in again or continue as a guest.",
          },
          { status: 401 }
        );
      }

      verifiedUserId = authData.user.id;

      // Link patient profile only if it exists and strictly belongs to this verified user
      const { data: patientRow, error: patientLookupError } = await adminClient
        .from("patients")
        .select("id, user_id")
        .eq("user_id", verifiedUserId)
        .maybeSingle();

      if (patientLookupError) {
        return NextResponse.json(
          {
            error:
              "Unable to verify your patient profile right now. Please try again shortly.",
          },
          { status: 503 }
        );
      }

      if (patientRow && patientRow.user_id === verifiedUserId) {
        verifiedPatientId = patientRow.id;
      }
    }

    // 10. Pre-check active slot state: duplicate same-phone (pending/confirmed) & confirmed-slot conflicts
    const normalizedPhone = normalizePhoneNumber(rawPhone);
    const activeSlotKey = `${normalizedPhone}|${preferredDate}|${preferredTime}`;

    if (inFlightSlotKeys.has(activeSlotKey)) {
      return duplicateAppointmentResponse();
    }
    inFlightSlotKeys.add(activeSlotKey);

    try {
      const { data: slotRows, error: conflictCheckError } = await adminClient
        .from("appointments")
        .select("id, phone, status")
        .eq("preferred_date", preferredDate)
        .eq("preferred_time", preferredTime)
        .in("status", ["pending", "confirmed"]);

      if (conflictCheckError) {
        return NextResponse.json(
          {
            error:
              "Unable to verify slot availability with the booking database. Please try again or call 094923 44288.",
          },
          { status: 503 }
        );
      }

      const activeList = slotRows ?? [];

      const hasDuplicatePhoneBooking = activeList.some(
        (row) => normalizePhoneNumber(row.phone) === normalizedPhone
      );
      if (hasDuplicatePhoneBooking) {
        return duplicateAppointmentResponse();
      }

      const hasConfirmedSlotConflict = activeList.some(
        (row) => row.status === "confirmed"
      );
      if (hasConfirmedSlotConflict) {
        return NextResponse.json(
          {
            error:
              "This date and time slot already has a confirmed appointment. Please select another available time.",
          },
          { status: 409 }
        );
      }

      // 11. Insert pending appointment request (always force status = 'pending' server-side)
      const { data: created, error: insertError } = await adminClient
        .from("appointments")
        .insert({
          patient_id: verifiedPatientId,
          user_id: verifiedUserId,
          full_name: fullName,
          phone: rawPhone,
          email: cleanEmail,
          treatment,
          preferred_date: preferredDate,
          preferred_time: preferredTime,
          notes: cleanNotes,
          doctor_name: DOCTOR_PROFILE.name,
          status: "pending",
        })
        .select("id, status, treatment, preferred_date, preferred_time, doctor_name")
        .single();

      if (insertError) {
        if (insertError.code === "23505") {
          const errText = `${insertError.message ?? ""} ${insertError.details ?? ""}`;
          if (errText.includes("idx_appointments_active_phone_slot_unique")) {
            return duplicateAppointmentResponse();
          }

          return NextResponse.json(
            {
              error:
                "This date and time slot already has a confirmed appointment. Please select another available time.",
            },
            { status: 409 }
          );
        }

        if (insertError.code === "23514") {
          return NextResponse.json(
            {
              error:
                "One or more appointment details did not meet clinic scheduling rules. Please review your entries.",
            },
            { status: 400 }
          );
        }

        return NextResponse.json(
          {
            error:
              "Unable to save your appointment request right now. Please try again or call 094923 44288.",
          },
          { status: 503 }
        );
      }

      return NextResponse.json(
        {
          booking: {
            id: created.id,
            status: created.status,
            treatment: created.treatment,
            preferredDate: created.preferred_date,
            preferredTime: created.preferred_time,
            doctorName: created.doctor_name,
          },
        },
        {
          status: 201,
          headers: { "Cache-Control": "no-store" },
        }
      );
    } finally {
      inFlightSlotKeys.delete(activeSlotKey);
    }
  } catch {
    return NextResponse.json(
      {
        error:
          "Something went wrong while submitting your appointment request. Please try again.",
      },
      { status: 500 }
    );
  }
}
