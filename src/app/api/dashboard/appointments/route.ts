import { NextResponse } from "next/server";
import { getAuthenticatedPatientDashboardData } from "@/lib/patient-appointments";

export const maxDuration = 30;

/**
 * Returns appointments belonging strictly to the currently authenticated Clerk
 * user's verified email address(es). Never trusts query parameters or client
 * identifiers, and never exposes another patient's records.
 */
export async function GET() {
  try {
    const result = await getAuthenticatedPatientDashboardData();

    if (!result.authenticated) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required. Please sign in to view your appointments.",
        },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        patient: result.patient,
        appointments: result.appointments,
        stats: result.stats,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to load your appointments right now. Please try again.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
