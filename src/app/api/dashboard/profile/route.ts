import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedPatientDashboardData,
  updateAuthenticatedPatientProfile,
} from "@/lib/patient-appointments";

export const maxDuration = 30;

const MAX_REQUEST_BYTES = 8 * 1024;
const MAX_FULL_NAME_CHARS = 100;
const MAX_PHONE_CHARS = 30;

function validateProfilePayload(payload: Record<string, unknown>):
  | { valid: true; fullName: string; phone: string | null }
  | { valid: false; error: string } {
  const fullName =
    typeof payload.fullName === "string"
      ? payload.fullName.trim().replace(/\s+/g, " ")
      : "";

  if (
    fullName.length < 2 ||
    fullName.length > MAX_FULL_NAME_CHARS ||
    !/[a-zA-Z]{2,}/.test(fullName.replace(/[^a-zA-Z]/g, ""))
  ) {
    return {
      valid: false,
      error: `Please enter a valid full name (2 to ${MAX_FULL_NAME_CHARS} characters).`,
    };
  }

  const rawPhone =
    typeof payload.phone === "string" ? payload.phone.trim() : "";

  if (!rawPhone) {
    return { valid: true, fullName, phone: null };
  }

  if (rawPhone.length > MAX_PHONE_CHARS || /[a-zA-Z]/.test(rawPhone)) {
    return {
      valid: false,
      error:
        "Please enter a valid 10-to-13 digit phone number (or leave it blank).",
    };
  }

  const phoneDigits = rawPhone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    return {
      valid: false,
      error:
        "Please enter a valid 10-to-13 digit phone number (or leave it blank).",
    };
  }

  return { valid: true, fullName, phone: rawPhone };
}

/**
 * Returns the authenticated patient's profile sourced from Clerk and Supabase
 * `public.patients`. Never accepts patient IDs or emails from query params.
 */
export async function GET() {
  try {
    const result = await getAuthenticatedPatientDashboardData();
    if (!result.authenticated) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required. Please sign in to view your profile.",
        },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        profile: result.patient,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to load your profile right now.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

/**
 * Updates the authenticated patient's full name and phone number in Clerk
 * and Supabase `public.patients`. Never permits changing verified email or
 * targeting another user's profile.
 */
export async function PATCH(request: NextRequest) {
  try {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const len = Number(contentLengthHeader);
      if (Number.isFinite(len) && len > MAX_REQUEST_BYTES) {
        return NextResponse.json(
          { success: false, error: "Request payload is too large." },
          { status: 413, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
      return NextResponse.json(
        { success: false, error: "Request payload is too large." },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "Invalid profile update payload." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const payload = body as Record<string, unknown>;

    // Explicit guard: verified email changes are never accepted by this endpoint
    if (
      typeof payload.email === "string" &&
      payload.email.trim().length > 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Verified email addresses cannot be modified from this profile form.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const validation = validateProfilePayload(payload);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const updateResult = await updateAuthenticatedPatientProfile({
      fullName: validation.fullName,
      phone: validation.phone,
    });

    if (!updateResult.ok) {
      return NextResponse.json(
        { success: false, error: updateResult.error },
        { status: updateResult.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        profile: updateResult.profile,
        message: "Your profile has been updated.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to save your profile changes right now. Please try again.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
