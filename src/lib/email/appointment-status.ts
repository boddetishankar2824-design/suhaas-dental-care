import type { SupabaseClient } from "@supabase/supabase-js";
import {
  claimAndSendAppointmentNotification,
  type NotificationAttemptResult,
} from "@/lib/email/appointment-notifications";
import type { EmailTransport } from "@/lib/email/mailer";

export const ALLOWED_STAFF_STATUS_TARGETS = new Set([
  "confirmed",
  "cancelled",
  "completed",
  "rescheduled",
] as const);

export type StaffTargetStatus =
  | "confirmed"
  | "cancelled"
  | "completed"
  | "rescheduled";

const ALLOWED_SOURCE_STATUSES: Record<StaffTargetStatus, string[]> = {
  confirmed: ["pending"],
  cancelled: ["pending", "confirmed"],
  completed: ["confirmed"],
  rescheduled: ["pending", "confirmed"],
};

export type StaffStatusTransitionResult =
  | {
      ok: true;
      transitioned: boolean;
      appointment: {
        id: string;
        status: string;
        treatment: string;
        preferredDate: string;
        preferredTime: string;
        doctorName: string | null;
      };
      notification: NotificationAttemptResult | null;
    }
  | {
      ok: false;
      status: 404 | 409 | 503;
      error: string;
    };

async function runIsolatedNotification(
  adminClient: SupabaseClient,
  options: {
    appointmentId: string;
    kind: "confirmed" | "cancelled";
    cancellationReason?: string | null;
    transport?: EmailTransport;
  }
): Promise<NotificationAttemptResult> {
  try {
    return await claimAndSendAppointmentNotification(adminClient, {
      appointmentId: options.appointmentId,
      kind: options.kind,
      expectedStatuses: [options.kind],
      cancellationReason: options.cancellationReason,
      transport: options.transport,
    });
  } catch {
    return {
      status: "delivery_failed",
      kind: options.kind,
      appointmentId: options.appointmentId,
      reason: "Unexpected error while sending appointment notification email.",
      retryable: true,
    };
  }
}

/**
 * Performs an authorized, atomic appointment status transition and triggers
 * the corresponding confirmation or cancellation email without ever rolling back
 * the database update if email delivery fails.
 */
export async function updateAppointmentStatusByStaff(
  adminClient: SupabaseClient,
  options: {
    appointmentId: string;
    targetStatus: StaffTargetStatus;
    cancellationReason?: string | null;
    retryNotification?: boolean;
    transport?: EmailTransport;
  }
): Promise<StaffStatusTransitionResult> {
  const { data: existing, error: lookupError } = await adminClient
    .from("appointments")
    .select("id, status, treatment, preferred_date, preferred_time, doctor_name")
    .eq("id", options.appointmentId)
    .maybeSingle();

  if (lookupError) {
    return {
      ok: false,
      status: 503,
      error: "Unable to read appointment record right now.",
    };
  }

  if (!existing) {
    return {
      ok: false,
      status: 404,
      error: "Appointment not found.",
    };
  }

  // Idempotent no-op when appointment already holds the target status.
  if (existing.status === options.targetStatus) {
    let notification: NotificationAttemptResult | null = null;

    if (
      options.retryNotification &&
      (options.targetStatus === "confirmed" ||
        options.targetStatus === "cancelled")
    ) {
      notification = await runIsolatedNotification(adminClient, {
        appointmentId: existing.id,
        kind: options.targetStatus,
        cancellationReason: options.cancellationReason,
        transport: options.transport,
      });
    }

    return {
      ok: true,
      transitioned: false,
      appointment: {
        id: existing.id,
        status: existing.status,
        treatment: existing.treatment,
        preferredDate: existing.preferred_date,
        preferredTime: existing.preferred_time,
        doctorName: existing.doctor_name,
      },
      notification,
    };
  }

  const allowedSources = ALLOWED_SOURCE_STATUSES[options.targetStatus];
  if (!allowedSources.includes(existing.status)) {
    return {
      ok: false,
      status: 409,
      error: `Cannot transition appointment from '${existing.status}' to '${options.targetStatus}'.`,
    };
  }

  const { data: updated, error: updateError } = await adminClient
    .from("appointments")
    .update({ status: options.targetStatus })
    .eq("id", options.appointmentId)
    .in("status", allowedSources)
    .select("id, status, treatment, preferred_date, preferred_time, doctor_name")
    .maybeSingle();

  if (updateError) {
    return {
      ok: false,
      status: 503,
      error: "Unable to update appointment status right now.",
    };
  }

  if (!updated) {
    return {
      ok: false,
      status: 409,
      error:
        "Appointment status changed concurrently. Please refresh and check its current status.",
    };
  }

  let notification: NotificationAttemptResult | null = null;
  if (
    options.targetStatus === "confirmed" ||
    options.targetStatus === "cancelled"
  ) {
    notification = await runIsolatedNotification(adminClient, {
      appointmentId: updated.id,
      kind: options.targetStatus,
      cancellationReason: options.cancellationReason,
      transport: options.transport,
    });
  }

  return {
    ok: true,
    transitioned: true,
    appointment: {
      id: updated.id,
      status: updated.status,
      treatment: updated.treatment,
      preferredDate: updated.preferred_date,
      preferredTime: updated.preferred_time,
      doctorName: updated.doctor_name,
    },
    notification,
  };
}
