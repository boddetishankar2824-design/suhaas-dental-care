import { NextRequest, NextResponse } from "next/server";
import { DOCTOR_PROFILE } from "@/data/appointment";
import {
  ALLOWED_TIME_SLOTS,
  ALLOWED_TREATMENTS,
  escapeSqlLikePattern,
  getClinicCurrentDateTime,
  normalizeEmail,
  parseValidIsoDate,
} from "@/lib/appointment-validation";
import { claimAndSendAppointmentNotification } from "@/lib/email/appointment-notifications";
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

// Best-effort per-instance burst throttle; production multi-instance limits on
// Vercel should also use persistent distributed rate limiting (e.g., Upstash/WAF).
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
const ipSubmissionLog = new Map<string, number[]>();

// Per-instance in-flight guards preventing simultaneous double-submits or
// concurrent same-slot collisions alongside DB partial unique indexes.
const inFlightEmailKeys = new Set<string>();
const inFlightPhoneSlotKeys = new Set<string>();
const inFlightActiveSlotKeys = new Set<string>();

function normalizePhoneNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function duplicateEmailAppointmentResponse() {
  return NextResponse.json(
    {
      success: false,
      code: "DUPLICATE_EMAIL_APPOINTMENT",
      message: "You have already booked an appointment with us!",
      detail:
        "Create an account using the same email address to access your appointment details and continue with the next steps.",
    },
    { status: 409, headers: { "Cache-Control": "no-store" } }
  );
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

function slotAlreadyBookedResponse() {
  return NextResponse.json(
    {
      success: false,
      code: "SLOT_ALREADY_BOOKED",
      error: "This slot is already booked. Please select another time.",
      message: "This slot is already booked. Please select another time.",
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

function isLoopbackIp(ip: string): boolean {
  return ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
}

function isBurstLimited(ip: string): boolean {
  if (ip === "unknown" || isLoopbackIp(ip)) return false;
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
      cleanEmail = normalizeEmail(rawEmail);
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

    // 10. Pre-check active booking state: normalized active email, phone+slot, & active slot conflict
    const normalizedPhone = normalizePhoneNumber(rawPhone);
    const phoneSlotKey = `${normalizedPhone}|${preferredDate}|${preferredTime}`;
    const activeSlotKey = `${preferredDate}|${preferredTime}`;

    if (cleanEmail && inFlightEmailKeys.has(cleanEmail)) {
      return duplicateEmailAppointmentResponse();
    }
    if (inFlightPhoneSlotKeys.has(phoneSlotKey)) {
      return duplicateAppointmentResponse();
    }
    if (inFlightActiveSlotKeys.has(activeSlotKey)) {
      return slotAlreadyBookedResponse();
    }

    if (cleanEmail) {
      inFlightEmailKeys.add(cleanEmail);
    }
    inFlightPhoneSlotKeys.add(phoneSlotKey);
    inFlightActiveSlotKeys.add(activeSlotKey);

    try {
      if (cleanEmail) {
        const { data: emailRows, error: emailCheckError } = await adminClient
          .from("appointments")
          .select("id, email, status")
          .in("status", ["pending", "confirmed"])
          .ilike("email", escapeSqlLikePattern(cleanEmail));

        if (emailCheckError) {
          return NextResponse.json(
            {
              error:
                "Unable to verify your existing appointments right now. Please try again or call 094923 44288.",
            },
            { status: 503 }
          );
        }

        const hasActiveEmailBooking = (emailRows ?? []).some(
          (row) => row.email && normalizeEmail(row.email) === cleanEmail
        );
        if (hasActiveEmailBooking) {
          return duplicateEmailAppointmentResponse();
        }
      }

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

      if (activeList.length > 0) {
        return slotAlreadyBookedResponse();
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
          if (errText.includes("idx_appointments_active_email_unique")) {
            return duplicateEmailAppointmentResponse();
          }
          if (errText.includes("idx_appointments_active_phone_slot_unique")) {
            return duplicateAppointmentResponse();
          }

          return slotAlreadyBookedResponse();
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

      // 12. Send "Booking Received" email after DB insert succeeds.
      // Email errors must never roll back or fail a saved appointment booking.
      if (cleanEmail) {
        try {
          await claimAndSendAppointmentNotification(adminClient, {
            appointmentId: created.id,
            kind: "booking_received",
            expectedStatuses: ["pending"],
          });
        } catch {
          // Intentionally isolated so booking succeeds even if email delivery fails.
        }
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
      if (cleanEmail) {
        inFlightEmailKeys.delete(cleanEmail);
      }
      inFlightPhoneSlotKeys.delete(phoneSlotKey);
      inFlightActiveSlotKeys.delete(activeSlotKey);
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
