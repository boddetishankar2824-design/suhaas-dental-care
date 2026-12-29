import { NextRequest, NextResponse } from "next/server";
import { CLINIC_TIMEZONE } from "@/lib/appointment-validation";
import {
  CRON_RUNTIME_BUDGET_MS,
  run24HourAppointmentReminders,
  runPendingBookingReceivedRetries,
} from "@/lib/email/appointment-notifications";
import { verifyBearerOrHeaderSecret } from "@/lib/server-secret-auth";
import {
  getSupabaseAdminClient,
  getSupabaseAdminConfigStatus,
} from "@/lib/supabase-admin";

export const maxDuration = 30;

/**
 * Hourly cron handler (invoked by GitHub Actions using Authorization: Bearer CRON_SECRET).
 * 1. Sends idempotent 24-hour reminders for confirmed appointments in Asia/Kolkata.
 * 2. Retries unsent/failed booking-received acknowledgements for pending appointments
 *    using the remaining runtime budget and 5-minute claim leases.
 */
export async function GET(request: NextRequest) {
  const auth = verifyBearerOrHeaderSecret(request, "CRON_SECRET");
  if (!auth.ok) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabaseConfig = getSupabaseAdminConfigStatus();
  if (!supabaseConfig.configured) {
    return NextResponse.json(
      { success: false, error: "Supabase admin client is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const deadlineMs = Date.now() + CRON_RUNTIME_BUDGET_MS;

    const summary = await run24HourAppointmentReminders(adminClient, {
      deadlineMs,
    });
    const bookingReceivedRetries = await runPendingBookingReceivedRetries(
      adminClient,
      { deadlineMs }
    );

    return NextResponse.json(
      {
        success: true,
        timezone: CLINIC_TIMEZONE,
        scanned: summary.scanned,
        eligible: summary.eligible,
        acceptedByProvider: summary.acceptedByProvider,
        deferredOrSkipped: summary.deferredOrSkipped,
        failed: summary.failed,
        cappedByLimit: summary.cappedByLimit,
        stoppedForTimeBudget: summary.stoppedForTimeBudget,
        migrationPending:
          summary.migrationPending || bookingReceivedRetries.migrationPending,
        bookingReceivedRetries: {
          scanned: bookingReceivedRetries.scanned,
          eligible: bookingReceivedRetries.eligible,
          acceptedByProvider: bookingReceivedRetries.acceptedByProvider,
          deferredOrSkipped: bookingReceivedRetries.deferredOrSkipped,
          failed: bookingReceivedRetries.failed,
          cappedByLimit: bookingReceivedRetries.cappedByLimit,
          stoppedForTimeBudget: bookingReceivedRetries.stoppedForTimeBudget,
          migrationPending: bookingReceivedRetries.migrationPending,
        },
        deliveryNote:
          "acceptedByProvider indicates Resend queued the email; actual inbox delivery requires verified DNS (SPF/DKIM) and recipient server acceptance.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to process appointment reminders right now.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
