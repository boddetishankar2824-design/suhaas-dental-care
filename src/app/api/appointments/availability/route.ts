import { NextRequest, NextResponse } from "next/server";
import { CLINIC_TIME_SESSIONS } from "@/data/appointment";
import {
  getClinicCurrentDateTime,
  parseValidIsoDate,
} from "@/lib/appointment-validation";
import {
  getSupabaseAdminClient,
  getSupabaseAdminConfigStatus,
} from "@/lib/supabase-admin";

export const maxDuration = 30;

const ORDERED_SLOTS = CLINIC_TIME_SESSIONS.flatMap((session) =>
  session.slots.map((slot) => slot.label)
);

export async function GET(request: NextRequest) {
  try {
    const rawDate = request.nextUrl.searchParams.get("date")?.trim() ?? "";

    const dateCheck = parseValidIsoDate(rawDate);
    if (!dateCheck.valid) {
      return NextResponse.json(
        {
          success: false,
          error: "Please provide a valid date in YYYY-MM-DD format.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (dateCheck.isSunday) {
      return NextResponse.json(
        {
          success: false,
          error: "Suhaas Dental Care is closed on Sundays.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const clinicNow = getClinicCurrentDateTime();
    if (rawDate < clinicNow.isoDate) {
      return NextResponse.json(
        {
          success: false,
          error: "Past dates cannot be queried for appointment availability.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const adminConfig = getSupabaseAdminConfigStatus();
    if (!adminConfig.configured) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Slot availability service is not configured yet. Please call 094923 44288.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const adminClient = getSupabaseAdminClient();

    // Return ONLY pending or confirmed time-slot labels — never expose patient PII or IDs
    const { data: rows, error: queryError } = await adminClient
      .from("appointments")
      .select("preferred_time")
      .eq("preferred_date", rawDate)
      .in("status", ["pending", "confirmed"]);

    if (queryError) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to fetch real-time slot availability right now. Please try again.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const confirmedSet = new Set(
      (rows ?? []).map((row) => row.preferred_time)
    );
    const bookedSlots = ORDERED_SLOTS.filter((label) =>
      confirmedSet.has(label)
    );

    return NextResponse.json(
      {
        success: true,
        date: rawDate,
        bookedSlots,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error:
          "Something went wrong while checking slot availability. Please try again.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
