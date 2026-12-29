import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ALLOWED_TIME_SLOTS,
  CLINIC_TIMEZONE,
  normalizeEmail,
  parseValidIsoDate,
} from "@/lib/appointment-validation";
import {
  isValidEmailAddress,
  sendTransactionalEmail,
  type EmailTransport,
} from "@/lib/email/mailer";
import {
  buildAppointmentCancelledEmail,
  buildAppointmentConfirmedEmail,
  buildAppointmentReminderEmail,
  buildBookingReceivedEmail,
  type AppointmentEmailPayload,
  type RenderedEmailTemplate,
} from "@/lib/email/templates";

export type AppointmentNotificationKind =
  | "booking_received"
  | "confirmed"
  | "reminder_24h"
  | "cancelled";

export type NotificationSentColumn =
  | "booking_received_email_sent_at"
  | "confirmation_email_sent_at"
  | "reminder_24h_email_sent_at"
  | "cancellation_email_sent_at";

export type NotificationClaimColumn =
  | "booking_received_email_claimed_at"
  | "confirmation_email_claimed_at"
  | "reminder_24h_email_claimed_at"
  | "cancellation_email_claimed_at";

const KIND_TO_COLUMNS: Record<
  AppointmentNotificationKind,
  { claimedCol: NotificationClaimColumn; sentCol: NotificationSentColumn }
> = {
  booking_received: {
    claimedCol: "booking_received_email_claimed_at",
    sentCol: "booking_received_email_sent_at",
  },
  confirmed: {
    claimedCol: "confirmation_email_claimed_at",
    sentCol: "confirmation_email_sent_at",
  },
  reminder_24h: {
    claimedCol: "reminder_24h_email_claimed_at",
    sentCol: "reminder_24h_email_sent_at",
  },
  cancelled: {
    claimedCol: "cancellation_email_claimed_at",
    sentCol: "cancellation_email_sent_at",
  },
};

const APPOINTMENT_SELECT_COLUMNS =
  "id, full_name, email, treatment, preferred_date, preferred_time, doctor_name, status, created_at, updated_at, booking_received_email_claimed_at, booking_received_email_sent_at, confirmation_email_claimed_at, confirmation_email_sent_at, reminder_24h_email_claimed_at, reminder_24h_email_sent_at, cancellation_email_claimed_at, cancellation_email_sent_at";

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/**
 * In-flight claim lease TTL (5 minutes = 10x Vercel route maxDuration).
 * Prevents parallel runs from double-sending while ensuring crashed workers'
 * orphaned claims expire and recover safely on the next retry/cron run.
 */
export const CLAIM_LEASE_TTL_MS = 5 * 60 * 1000;
export const CRON_RUNTIME_BUDGET_MS = 22 * 1000;
export const DEFAULT_REMINDER_MAX_PER_RUN = 25;
export const DEFAULT_BOOKING_RETRY_MAX_PER_RUN = 20;

export interface AppointmentNotificationRecord {
  id: string;
  full_name: string;
  email: string | null;
  treatment: string;
  preferred_date: string;
  preferred_time: string;
  doctor_name: string | null;
  status: string;
  created_at: string | null;
  updated_at: string | null;
  booking_received_email_claimed_at: string | null;
  booking_received_email_sent_at: string | null;
  confirmation_email_claimed_at: string | null;
  confirmation_email_sent_at: string | null;
  reminder_24h_email_claimed_at: string | null;
  reminder_24h_email_sent_at: string | null;
  cancellation_email_claimed_at: string | null;
  cancellation_email_sent_at: string | null;
}

export type NotificationAttemptResult =
  | {
      status: "accepted_by_provider";
      deliveryState: "queued_with_provider";
      kind: AppointmentNotificationKind;
      appointmentId: string;
      messageId: string | null;
    }
  | {
      status: "skipped_no_email";
      kind: AppointmentNotificationKind;
      appointmentId: string;
    }
  | {
      status: "already_sent_or_ineligible";
      kind: AppointmentNotificationKind;
      appointmentId: string;
    }
  | {
      status: "migration_pending";
      kind: AppointmentNotificationKind;
      appointmentId: string;
      reason: string;
    }
  | {
      status: "delivery_failed";
      kind: AppointmentNotificationKind;
      appointmentId: string;
      reason: string;
      retryable: boolean;
    };

export interface ReminderEligibilityResult {
  eligible: boolean;
  reason:
    | "eligible"
    | "not_confirmed"
    | "missing_email"
    | "already_reminded"
    | "active_claim_in_progress"
    | "invalid_slot"
    | "slot_in_past"
    | "too_early"
    | "confirmed_within_6h_of_visit"
    | "confirmed_recently_defer_reminder";
  hoursUntilSlot?: number;
  slotUtcMs?: number;
}

function isMissingTrackingColumnError(error: {
  code?: string | null;
  message?: string | null;
}): boolean {
  const code = error.code ?? "";
  const message = error.message ?? "";
  return (
    code === "42703" ||
    code === "PGRST204" ||
    message.includes("email_sent_at") ||
    message.includes("email_claimed_at")
  );
}

/**
 * Converts a YYYY-MM-DD clinic date and CLINIC_TIME_SESSIONS time label
 * into its exact UTC epoch millisecond timestamp in Asia/Kolkata (+05:30).
 */
export function parseClinicSlotUtcMs(
  preferredDate: string,
  preferredTime: string
): number | null {
  const parsedDate = parseValidIsoDate(preferredDate);
  if (!parsedDate.valid) return null;

  const minutesFromMidnight = ALLOWED_TIME_SLOTS.get(preferredTime);
  if (minutesFromMidnight === undefined) return null;

  const [year, month, day] = preferredDate.split("-").map(Number);
  const istMidnightAsUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0);
  return istMidnightAsUtcMs + minutesFromMidnight * 60 * 1000 - IST_OFFSET_MS;
}

/**
 * Returns YYYY-MM-DD in Asia/Kolkata for [today + offsetDays].
 */
export function getClinicIsoDateOffset(
  offsetDays: number,
  nowMs = Date.now()
): string {
  const targetMs = nowMs + offsetDays * 24 * HOUR_MS;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(targetMs));
}

/**
 * Evaluates whether a confirmed appointment should receive its 24h reminder
 * at `nowMs`, strictly respecting Asia/Kolkata time and active claim leases.
 * Uses only `confirmation_email_sent_at` (never `updated_at`) so trigger-driven
 * `updated_at` bumps never suppress legitimate reminders.
 */
export function evaluateReminderEligibility(
  row: Pick<
    AppointmentNotificationRecord,
    | "status"
    | "email"
    | "preferred_date"
    | "preferred_time"
    | "reminder_24h_email_claimed_at"
    | "reminder_24h_email_sent_at"
    | "confirmation_email_sent_at"
  >,
  nowMs = Date.now()
): ReminderEligibilityResult {
  if (row.status !== "confirmed") {
    return { eligible: false, reason: "not_confirmed" };
  }

  if (!row.email || !isValidEmailAddress(row.email)) {
    return { eligible: false, reason: "missing_email" };
  }

  if (row.reminder_24h_email_sent_at) {
    return { eligible: false, reason: "already_reminded" };
  }

  if (row.reminder_24h_email_claimed_at) {
    const claimedMs = Date.parse(row.reminder_24h_email_claimed_at);
    if (Number.isFinite(claimedMs) && nowMs - claimedMs < CLAIM_LEASE_TTL_MS) {
      return { eligible: false, reason: "active_claim_in_progress" };
    }
  }

  const slotUtcMs = parseClinicSlotUtcMs(
    row.preferred_date,
    row.preferred_time
  );
  if (slotUtcMs === null) {
    return { eligible: false, reason: "invalid_slot" };
  }

  const hoursUntilSlot = (slotUtcMs - nowMs) / HOUR_MS;
  if (hoursUntilSlot <= 0) {
    return {
      eligible: false,
      reason: "slot_in_past",
      hoursUntilSlot,
      slotUtcMs,
    };
  }

  // Allow 30 minutes ahead of 24h so hourly GitHub Actions schedule jitter
  // does not delay a 24h slot until ~23h.
  if (hoursUntilSlot > 24.5) {
    return {
      eligible: false,
      reason: "too_early",
      hoursUntilSlot,
      slotUtcMs,
    };
  }

  if (row.confirmation_email_sent_at) {
    const confirmedMs = Date.parse(row.confirmation_email_sent_at);
    if (Number.isFinite(confirmedMs)) {
      const leadTimeHoursAtConfirmation = (slotUtcMs - confirmedMs) / HOUR_MS;
      const hoursSinceConfirmed = (nowMs - confirmedMs) / HOUR_MS;

      // Confirmed fewer than 6h before the visit: confirmation email already
      // supplied all clinic/time details right before the appointment.
      if (leadTimeHoursAtConfirmation < 6) {
        return {
          eligible: false,
          reason: "confirmed_within_6h_of_visit",
          hoursUntilSlot,
          slotUtcMs,
        };
      }

      // Confirmed between 6h and 24h before the visit: defer on immediate next
      // hourly check so patient is not emailed twice within 4 hours.
      if (leadTimeHoursAtConfirmation < 24 && hoursSinceConfirmed < 4) {
        return {
          eligible: false,
          reason: "confirmed_recently_defer_reminder",
          hoursUntilSlot,
          slotUtcMs,
        };
      }
    }
  }

  return { eligible: true, reason: "eligible", hoursUntilSlot, slotUtcMs };
}

function renderTemplateForKind(
  kind: AppointmentNotificationKind,
  row: AppointmentNotificationRecord,
  cancellationReason?: string | null
): RenderedEmailTemplate {
  const payload: AppointmentEmailPayload = {
    id: row.id,
    fullName: row.full_name,
    treatment: row.treatment,
    preferredDate: row.preferred_date,
    preferredTime: row.preferred_time,
    doctorName: row.doctor_name,
    reason: cancellationReason,
  };

  switch (kind) {
    case "booking_received":
      return buildBookingReceivedEmail(payload);
    case "confirmed":
      return buildAppointmentConfirmedEmail(payload);
    case "reminder_24h":
      return buildAppointmentReminderEmail(payload);
    case "cancelled":
      return buildAppointmentCancelledEmail(payload);
  }
}

async function releaseClaimLease(
  adminClient: SupabaseClient,
  appointmentId: string,
  claimedCol: NotificationClaimColumn,
  claimIso: string
) {
  await adminClient
    .from("appointments")
    .update({ [claimedCol]: null })
    .eq("id", appointmentId)
    .eq(claimedCol, claimIso);
}

/**
 * Concurrency-safe lease acquisition, email submission, and finalization:
 * 1. Atomically acquires a 5-minute lease (`claimed_at`) only when `sent_at IS NULL`
 *    and (`claimed_at IS NULL` OR `claimed_at < staleCutoff`).
 * 2. Calls Resend (`sendTransactionalEmail`).
 * 3. Only if Resend accepts (`accepted: true`), stamps `sent_at` and clears `claimed_at`.
 * 4. If Resend fails/rejects, immediately clears `claimed_at` so retries succeed.
 * 5. If the process crashes mid-flight before step 3, the 5-minute lease expires
 *    automatically so later retries/cron runs safely recover and resend.
 */
export async function claimAndSendAppointmentNotification(
  adminClient: SupabaseClient,
  options: {
    appointmentId: string;
    kind: AppointmentNotificationKind;
    expectedStatuses: string[];
    cancellationReason?: string | null;
    nowMs?: number;
    transport?: EmailTransport;
  }
): Promise<NotificationAttemptResult> {
  const { claimedCol, sentCol } = KIND_TO_COLUMNS[options.kind];
  const nowMs = options.nowMs ?? Date.now();
  const claimIso = new Date(nowMs).toISOString();
  const staleCutoffIso = new Date(nowMs - CLAIM_LEASE_TTL_MS).toISOString();

  const { data: claimed, error: claimError } = await adminClient
    .from("appointments")
    .update({ [claimedCol]: claimIso })
    .eq("id", options.appointmentId)
    .in("status", options.expectedStatuses)
    .is(sentCol, null)
    .or(`${claimedCol}.is.null,${claimedCol}.lt.${staleCutoffIso}`)
    .not("email", "is", null)
    .select(APPOINTMENT_SELECT_COLUMNS)
    .maybeSingle();

  if (claimError) {
    if (isMissingTrackingColumnError(claimError)) {
      return {
        status: "migration_pending",
        kind: options.kind,
        appointmentId: options.appointmentId,
        reason:
          "Email notification tracking columns are missing. Run the Step 3 Supabase migration.",
      };
    }

    return {
      status: "delivery_failed",
      kind: options.kind,
      appointmentId: options.appointmentId,
      reason: claimError.message || "Failed to acquire notification lease.",
      retryable: true,
    };
  }

  if (!claimed) {
    return {
      status: "already_sent_or_ineligible",
      kind: options.kind,
      appointmentId: options.appointmentId,
    };
  }

  const row = claimed as unknown as AppointmentNotificationRecord;
  const recipient = normalizeEmail(row.email ?? "");
  if (!isValidEmailAddress(recipient)) {
    await releaseClaimLease(adminClient, options.appointmentId, claimedCol, claimIso);
    return {
      status: "skipped_no_email",
      kind: options.kind,
      appointmentId: options.appointmentId,
    };
  }

  const template = renderTemplateForKind(
    options.kind,
    row,
    options.cancellationReason
  );

  const delivery = await sendTransactionalEmail(
    {
      to: recipient,
      subject: template.subject,
      html: template.html,
      text: template.text,
    },
    options.transport
  );

  if (!delivery.accepted) {
    if (delivery.retryable) {
      await releaseClaimLease(adminClient, options.appointmentId, claimedCol, claimIso);
    }

    return {
      status: "delivery_failed",
      kind: options.kind,
      appointmentId: options.appointmentId,
      reason: delivery.reason,
      retryable: delivery.retryable,
    };
  }

  const sentIso = new Date(
    options.nowMs !== undefined ? options.nowMs : Date.now()
  ).toISOString();

  // Persist sent_at and clear lease; retry once if transient DB hiccup occurs.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error: finalizeError } = await adminClient
      .from("appointments")
      .update({
        [sentCol]: sentIso,
        [claimedCol]: null,
      })
      .eq("id", options.appointmentId)
      .eq(claimedCol, claimIso);

    if (!finalizeError) break;
  }

  return {
    status: "accepted_by_provider",
    deliveryState: delivery.deliveryState,
    kind: options.kind,
    appointmentId: options.appointmentId,
    messageId: delivery.messageId,
  };
}

export interface ReminderBatchSummary {
  scanned: number;
  eligible: number;
  acceptedByProvider: number;
  deferredOrSkipped: number;
  failed: number;
  cappedByLimit: boolean;
  stoppedForTimeBudget: boolean;
  migrationPending: boolean;
  results: NotificationAttemptResult[];
}

export interface BookingReceivedRetryEligibilityResult {
  eligible: boolean;
  reason:
    | "eligible"
    | "not_pending"
    | "missing_email"
    | "already_sent"
    | "active_claim_in_progress"
    | "invalid_slot"
    | "slot_in_past";
  createdAtMs?: number;
}

/**
 * Evaluates whether a pending appointment with an unsent booking-received
 * email is eligible for retry at `nowMs`. Strictly excludes cancelled,
 * confirmed, completed, expired, and actively leased records.
 */
export function evaluateBookingReceivedRetryEligibility(
  row: Pick<
    AppointmentNotificationRecord,
    | "status"
    | "email"
    | "preferred_date"
    | "preferred_time"
    | "created_at"
    | "booking_received_email_claimed_at"
    | "booking_received_email_sent_at"
  >,
  nowMs = Date.now()
): BookingReceivedRetryEligibilityResult {
  if (row.status !== "pending") {
    return { eligible: false, reason: "not_pending" };
  }

  if (!row.email || !isValidEmailAddress(row.email)) {
    return { eligible: false, reason: "missing_email" };
  }

  if (row.booking_received_email_sent_at) {
    return { eligible: false, reason: "already_sent" };
  }

  if (row.booking_received_email_claimed_at) {
    const claimedMs = Date.parse(row.booking_received_email_claimed_at);
    if (Number.isFinite(claimedMs) && nowMs - claimedMs < CLAIM_LEASE_TTL_MS) {
      return { eligible: false, reason: "active_claim_in_progress" };
    }
  }

  const slotUtcMs = parseClinicSlotUtcMs(
    row.preferred_date,
    row.preferred_time
  );
  if (slotUtcMs === null) {
    return { eligible: false, reason: "invalid_slot" };
  }

  if (slotUtcMs <= nowMs) {
    return { eligible: false, reason: "slot_in_past" };
  }

  const parsedCreatedMs = row.created_at ? Date.parse(row.created_at) : NaN;
  const createdAtMs = Number.isFinite(parsedCreatedMs) ? parsedCreatedMs : 0;

  return { eligible: true, reason: "eligible", createdAtMs };
}

function emptyBatchSummary(migrationPending = false): ReminderBatchSummary {
  return {
    scanned: 0,
    eligible: 0,
    acceptedByProvider: 0,
    deferredOrSkipped: 0,
    failed: 0,
    cappedByLimit: false,
    stoppedForTimeBudget: false,
    migrationPending,
    results: [],
  };
}

async function processNotificationBatch(
  adminClient: SupabaseClient,
  items: AppointmentNotificationRecord[],
  options: {
    kind: AppointmentNotificationKind;
    expectedStatuses: string[];
    maxPerRun: number;
    nowMs: number;
    deadlineMs: number | null;
    transport?: EmailTransport;
  },
  summary: ReminderBatchSummary
) {
  if (items.length > options.maxPerRun) {
    summary.cappedByLimit = true;
  }

  const batch = items.slice(0, options.maxPerRun);

  for (const row of batch) {
    if (options.deadlineMs !== null && Date.now() >= options.deadlineMs) {
      summary.stoppedForTimeBudget = true;
      break;
    }

    const outcome = await claimAndSendAppointmentNotification(adminClient, {
      appointmentId: row.id,
      kind: options.kind,
      expectedStatuses: options.expectedStatuses,
      nowMs: options.nowMs,
      transport: options.transport,
    });

    summary.results.push(outcome);

    if (outcome.status === "accepted_by_provider") {
      summary.acceptedByProvider += 1;
    } else if (outcome.status === "migration_pending") {
      summary.migrationPending = true;
    } else if (outcome.status === "delivery_failed") {
      summary.failed += 1;
    } else {
      summary.deferredOrSkipped += 1;
    }
  }
}

/**
 * Scans confirmed appointments within the next ~24.5 hours in Asia/Kolkata,
 * orders them earliest-first, and sends idempotent 24h reminders without
 * duplicating deliveries across simultaneous invocations.
 */
export async function run24HourAppointmentReminders(
  adminClient: SupabaseClient,
  options?: {
    nowMs?: number;
    deadlineMs?: number;
    maxPerRun?: number;
    transport?: EmailTransport;
  }
): Promise<ReminderBatchSummary> {
  const startedAtMs = Date.now();
  const isDeterministicClock = options?.nowMs !== undefined;
  const nowMs = options?.nowMs ?? startedAtMs;
  const deadlineMs =
    options?.deadlineMs ??
    (isDeterministicClock ? null : startedAtMs + CRON_RUNTIME_BUDGET_MS);
  const maxPerRun = Math.max(
    1,
    options?.maxPerRun ?? DEFAULT_REMINDER_MAX_PER_RUN
  );

  const todayIst = getClinicIsoDateOffset(0, nowMs);
  const twoDaysAheadIst = getClinicIsoDateOffset(2, nowMs);

  const { data: candidates, error: fetchError } = await adminClient
    .from("appointments")
    .select(APPOINTMENT_SELECT_COLUMNS)
    .eq("status", "confirmed")
    .is("reminder_24h_email_sent_at", null)
    .not("email", "is", null)
    .gte("preferred_date", todayIst)
    .lte("preferred_date", twoDaysAheadIst);

  if (fetchError) {
    if (isMissingTrackingColumnError(fetchError)) {
      return emptyBatchSummary(true);
    }

    throw new Error(
      fetchError.message || "Unable to query confirmed appointments for reminders."
    );
  }

  const rows = (candidates ?? []) as unknown as AppointmentNotificationRecord[];
  const summary = emptyBatchSummary(false);
  summary.scanned = rows.length;

  const eligibleItems: Array<{
    row: AppointmentNotificationRecord;
    slotUtcMs: number;
  }> = [];

  for (const row of rows) {
    const check = evaluateReminderEligibility(row, nowMs);
    if (!check.eligible || check.slotUtcMs === undefined) {
      summary.deferredOrSkipped += 1;
      continue;
    }
    eligibleItems.push({ row, slotUtcMs: check.slotUtcMs });
  }

  // Process earliest upcoming slots first so urgent appointments take priority.
  eligibleItems.sort((a, b) => a.slotUtcMs - b.slotUtcMs);
  summary.eligible = eligibleItems.length;

  await processNotificationBatch(
    adminClient,
    eligibleItems.map((item) => item.row),
    {
      kind: "reminder_24h",
      expectedStatuses: ["confirmed"],
      maxPerRun,
      nowMs,
      deadlineMs,
      transport: options?.transport,
    },
    summary
  );

  return summary;
}

/**
 * Retries unsent/failed `booking_received` acknowledgement emails for active
 * pending appointments (oldest first), respecting the 5-minute claim lease,
 * per-run cap, and shared cron runtime budget.
 */
export async function runPendingBookingReceivedRetries(
  adminClient: SupabaseClient,
  options?: {
    nowMs?: number;
    deadlineMs?: number;
    maxPerRun?: number;
    transport?: EmailTransport;
  }
): Promise<ReminderBatchSummary> {
  const startedAtMs = Date.now();
  const isDeterministicClock = options?.nowMs !== undefined;
  const nowMs = options?.nowMs ?? startedAtMs;
  const deadlineMs =
    options?.deadlineMs ??
    (isDeterministicClock ? null : startedAtMs + CRON_RUNTIME_BUDGET_MS);
  const maxPerRun = Math.max(
    1,
    options?.maxPerRun ?? DEFAULT_BOOKING_RETRY_MAX_PER_RUN
  );
  const scanLimit = Math.max(maxPerRun * 2, 40);

  const todayIst = getClinicIsoDateOffset(0, nowMs);

  const { data: candidates, error: fetchError } = await adminClient
    .from("appointments")
    .select(APPOINTMENT_SELECT_COLUMNS)
    .eq("status", "pending")
    .is("booking_received_email_sent_at", null)
    .not("email", "is", null)
    .gte("preferred_date", todayIst)
    .order("created_at", { ascending: true })
    .limit(scanLimit);

  if (fetchError) {
    if (isMissingTrackingColumnError(fetchError)) {
      return emptyBatchSummary(true);
    }

    throw new Error(
      fetchError.message ||
        "Unable to query pending appointments for booking acknowledgement retries."
    );
  }

  const rows = (candidates ?? []) as unknown as AppointmentNotificationRecord[];
  const summary = emptyBatchSummary(false);
  summary.scanned = rows.length;

  const eligibleItems: Array<{
    row: AppointmentNotificationRecord;
    createdAtMs: number;
  }> = [];

  for (const row of rows) {
    const check = evaluateBookingReceivedRetryEligibility(row, nowMs);
    if (!check.eligible || check.createdAtMs === undefined) {
      summary.deferredOrSkipped += 1;
      continue;
    }
    eligibleItems.push({ row, createdAtMs: check.createdAtMs });
  }

  // Process older pending notifications first.
  eligibleItems.sort((a, b) => a.createdAtMs - b.createdAtMs);
  summary.eligible = eligibleItems.length;

  await processNotificationBatch(
    adminClient,
    eligibleItems.map((item) => item.row),
    {
      kind: "booking_received",
      expectedStatuses: ["pending"],
      maxPerRun,
      nowMs,
      deadlineMs,
      transport: options?.transport,
    },
    summary
  );

  return summary;
}
