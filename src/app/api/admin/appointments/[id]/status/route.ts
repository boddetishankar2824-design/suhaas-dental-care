import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_STAFF_STATUS_TARGETS,
  updateAppointmentStatusByStaff,
  type StaffTargetStatus,
} from "@/lib/email/appointment-status";
import { verifyBearerOrHeaderSecret } from "@/lib/server-secret-auth";
import {
  getSupabaseAdminClient,
  getSupabaseAdminConfigStatus,
} from "@/lib/supabase-admin";

export const maxDuration = 30;

const MAX_REQUEST_BYTES = 8 * 1024;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = verifyBearerOrHeaderSecret(
    request,
    "APPOINTMENT_ADMIN_SECRET",
    "x-admin-secret"
  );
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

  const { id } = await context.params;
  if (!id || !UUID_REGEX.test(id)) {
    return NextResponse.json(
      { success: false, error: "Valid appointment ID is required." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
      return NextResponse.json(
        { success: false, error: "Request payload too large." },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
      return NextResponse.json(
        { success: false, error: "Request payload too large." },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      );
    }
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, error: "Request body must be a JSON object." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const payload = body as Record<string, unknown>;
  const targetStatus =
    typeof payload.status === "string" ? payload.status.trim().toLowerCase() : "";

  if (!ALLOWED_STAFF_STATUS_TARGETS.has(targetStatus as StaffTargetStatus)) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Invalid target status. Allowed values: confirmed, cancelled, completed, rescheduled.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawReason =
    typeof payload.reason === "string" ? payload.reason.trim() : "";
  if (rawReason.length > 500) {
    return NextResponse.json(
      {
        success: false,
        error: "Cancellation reason must be 500 characters or fewer.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const retryNotification = payload.retryNotification === true;

  try {
    const adminClient = getSupabaseAdminClient();
    const result = await updateAppointmentStatusByStaff(adminClient, {
      appointmentId: id,
      targetStatus: targetStatus as StaffTargetStatus,
      cancellationReason: rawReason || null,
      retryNotification,
    });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        transitioned: result.transitioned,
        appointment: result.appointment,
        notification: result.notification,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to process status update right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
