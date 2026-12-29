import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import type {
  DashboardAppointmentItem,
  DashboardAppointmentStats,
  DashboardPatientProfile,
} from "@/data/appointment";
import {
  ALLOWED_TIME_SLOTS,
  escapeSqlLikePattern,
  getClinicCurrentDateTime,
  normalizeEmail,
} from "@/lib/appointment-validation";
import { isClerkServerConfigured } from "@/lib/clerk-config";
import {
  getSupabaseAdminClient,
  getSupabaseAdminConfigStatus,
} from "@/lib/supabase-admin";

interface DbAppointmentRow {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  treatment: string;
  preferred_date: string;
  preferred_time: string;
  notes: string | null;
  doctor_name: string;
  status: string;
  created_at: string;
}

interface DbPatientRow {
  id: string;
  user_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  created_at: string;
}

const ACTIVE_UPCOMING_STATUSES = new Set([
  "pending",
  "confirmed",
  "rescheduled",
]);

function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { firstName: parts[0] ?? fullName.trim(), lastName: "" };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function formatMemberSinceDate(input: number | string | null | undefined): string | null {
  if (!input) return null;
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function isAppointmentUpcomingInClinicTz(
  preferredDate: string,
  preferredTime: string,
  status: string,
  clinicDate: string,
  clinicMinutes: number
): boolean {
  if (!ACTIVE_UPCOMING_STATUSES.has(status)) return false;
  if (preferredDate > clinicDate) return true;
  if (preferredDate < clinicDate) return false;
  const slotMinutes = ALLOWED_TIME_SLOTS.get(preferredTime);
  if (slotMinutes === undefined) return true;
  return slotMinutes > clinicMinutes;
}

export type PatientDashboardDataResult =
  | { authenticated: false }
  | {
      authenticated: true;
      patient: DashboardPatientProfile;
      appointments: DashboardAppointmentItem[];
      stats: DashboardAppointmentStats;
      error: string | null;
    };

function extractVerifiedEmails(
  user: NonNullable<Awaited<ReturnType<typeof currentUser>>>
): { verifiedEmails: string[]; primaryVerifiedEmail: string } {
  const verifiedEmails = Array.from(
    new Set(
      [
        ...(user.emailAddresses ?? [])
          .filter((entry) => entry.verification?.status === "verified")
          .map((entry) => normalizeEmail(entry.emailAddress)),
        ...(user.primaryEmailAddress?.verification?.status === "verified"
          ? [normalizeEmail(user.primaryEmailAddress.emailAddress)]
          : []),
      ].filter(Boolean)
    )
  );

  const primaryVerifiedEmail =
    user.primaryEmailAddress?.verification?.status === "verified"
      ? normalizeEmail(user.primaryEmailAddress.emailAddress)
      : verifiedEmails[0] ?? "";

  return { verifiedEmails, primaryVerifiedEmail };
}

async function fetchPatientRecordByVerifiedEmails(
  verifiedEmails: string[]
): Promise<DbPatientRow | null> {
  if (
    verifiedEmails.length === 0 ||
    !getSupabaseAdminConfigStatus().configured
  ) {
    return null;
  }

  const adminClient = getSupabaseAdminClient();
  const baseQuery = adminClient
    .from("patients")
    .select("id, user_id, full_name, phone, email, created_at")
    .order("created_at", { ascending: true });

  const { data, error } =
    verifiedEmails.length === 1
      ? await baseQuery.ilike("email", escapeSqlLikePattern(verifiedEmails[0]))
      : await baseQuery.or(
          verifiedEmails
            .map(
              (em) =>
                `email.ilike."${escapeSqlLikePattern(em).replace(/"/g, "")}"`
            )
            .join(",")
        );

  if (error || !data) return null;

  const verifiedSet = new Set(verifiedEmails);
  return (
    (data as DbPatientRow[]).find(
      (row) => row.email && verifiedSet.has(normalizeEmail(row.email))
    ) ?? null
  );
}

/**
 * Authenticates the current Clerk session server-side and loads only the
 * patient profile and appointments linked to that user's verified email(s).
 */
export async function getAuthenticatedPatientDashboardData(): Promise<PatientDashboardDataResult> {
  if (typeof window !== "undefined") {
    throw new Error("patient-appointments must only run on the server.");
  }

  if (!isClerkServerConfigured()) {
    return { authenticated: false };
  }

  const { userId } = await auth();
  if (!userId) {
    return { authenticated: false };
  }

  const user = await currentUser();
  if (!user) {
    return { authenticated: false };
  }

  const { verifiedEmails, primaryVerifiedEmail } = extractVerifiedEmails(user);

  const clerkName = [user.firstName, user.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  let rawRows: DbAppointmentRow[] = [];
  let patientRecord: DbPatientRow | null = null;
  let errorMessage: string | null = null;

  if (verifiedEmails.length > 0) {
    if (!getSupabaseAdminConfigStatus().configured) {
      errorMessage =
        "Appointment records are temporarily unavailable. Please call 094923 44288.";
    } else {
      const adminClient = getSupabaseAdminClient();
      const apptQuery = adminClient
        .from("appointments")
        .select(
          "id, full_name, phone, email, treatment, preferred_date, preferred_time, notes, doctor_name, status, created_at"
        )
        .order("preferred_date", { ascending: true })
        .order("created_at", { ascending: false });

      const [apptResult, patRow] = await Promise.all([
        verifiedEmails.length === 1
          ? apptQuery.ilike("email", escapeSqlLikePattern(verifiedEmails[0]))
          : apptQuery.or(
              verifiedEmails
                .map(
                  (em) =>
                    `email.ilike."${escapeSqlLikePattern(em).replace(/"/g, "")}"`
                )
                .join(",")
            ),
        fetchPatientRecordByVerifiedEmails(verifiedEmails),
      ]);

      patientRecord = patRow;

      if (apptResult.error) {
        errorMessage =
          "Unable to load your appointments right now. Please try refreshing.";
      } else {
        const verifiedSet = new Set(verifiedEmails);
        rawRows = ((apptResult.data ?? []) as DbAppointmentRow[]).filter(
          (row) => row.email && verifiedSet.has(normalizeEmail(row.email))
        );
      }
    }
  }

  const clinicNow = getClinicCurrentDateTime();

  // Sort upcoming appointments nearest-first; past appointments reverse-chronologically
  const appointments: DashboardAppointmentItem[] = rawRows
    .map((row) => ({
      id: row.id,
      reference: `SDC-${row.id.slice(0, 8).toUpperCase()}`,
      fullName: row.full_name,
      phone: row.phone,
      email: row.email ? normalizeEmail(row.email) : primaryVerifiedEmail,
      treatment: row.treatment,
      preferredDate: row.preferred_date,
      preferredTime: row.preferred_time,
      notes: row.notes,
      doctorName: row.doctor_name,
      status: row.status,
      createdAt: row.created_at,
      isUpcoming: isAppointmentUpcomingInClinicTz(
        row.preferred_date,
        row.preferred_time,
        row.status,
        clinicNow.isoDate,
        clinicNow.minutesFromMidnight
      ),
    }))
    .sort((a, b) => {
      if (a.isUpcoming !== b.isUpcoming) return a.isUpcoming ? -1 : 1;

      const aMins = ALLOWED_TIME_SLOTS.get(a.preferredTime) ?? 0;
      const bMins = ALLOWED_TIME_SLOTS.get(b.preferredTime) ?? 0;

      if (a.isUpcoming && b.isUpcoming) {
        const dateCmp = a.preferredDate.localeCompare(b.preferredDate);
        if (dateCmp !== 0) return dateCmp;
        if (aMins !== bMins) return aMins - bMins;
        return a.createdAt.localeCompare(b.createdAt);
      }

      const dateCmpDesc = b.preferredDate.localeCompare(a.preferredDate);
      if (dateCmpDesc !== 0) return dateCmpDesc;
      if (bMins !== aMins) return bMins - aMins;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const stats: DashboardAppointmentStats = {
    total: appointments.length,
    upcoming: appointments.filter((item) => item.isUpcoming).length,
    pending: appointments.filter((item) => item.status === "pending").length,
  };

  const resolvedName = patientRecord?.full_name?.trim() || clerkName || "Patient";
  const clerkPhone =
    user.primaryPhoneNumber?.phoneNumber ??
    user.phoneNumbers?.[0]?.phoneNumber ??
    null;
  const matchedApptPhone =
    appointments.find((item) => Boolean(item.phone))?.phone ?? null;
  const resolvedPhone =
    patientRecord?.phone !== undefined
      ? patientRecord.phone
      : clerkPhone || matchedApptPhone;

  return {
    authenticated: true,
    patient: {
      fullName: resolvedName,
      initials: computeInitials(resolvedName),
      verifiedEmail:
        primaryVerifiedEmail ||
        user.primaryEmailAddress?.emailAddress ||
        "Verified Account",
      phone: resolvedPhone,
      avatarUrl: user.hasImage ? user.imageUrl : null,
      memberSince: formatMemberSinceDate(
        user.createdAt ?? patientRecord?.created_at
      ),
    },
    appointments,
    stats,
    error: errorMessage,
  };
}

async function resolveOrCreateSupabaseAuthUserId(
  email: string,
  fullName: string,
  clerkUserId: string
): Promise<string> {
  const adminClient = getSupabaseAdminClient();

  const { data: created, error: createError } =
    await adminClient.auth.admin.createUser({
      email,
      email_confirm: true,
      app_metadata: {
        auth_provider: "clerk",
        clerk_user_id: clerkUserId,
      },
      user_metadata: {
        full_name: fullName,
      },
    });

  if (!createError && created?.user?.id) {
    return created.user.id;
  }

  // Locate existing Supabase auth user by normalized email if already created earlier
  let page = 1;
  while (page <= 10) {
    const { data: pageData, error: listErr } =
      await adminClient.auth.admin.listUsers({ page, perPage: 200 });
    if (listErr || !pageData?.users?.length) break;
    const match = pageData.users.find(
      (u) => u.email && normalizeEmail(u.email) === email
    );
    if (match?.id) return match.id;
    if (pageData.users.length < 200) break;
    page += 1;
  }

  throw new Error(
    createError?.message || "Unable to resolve Supabase patient reference."
  );
}

export type UpdatePatientProfileResult =
  | { ok: false; status: 401 | 503; error: string }
  | { ok: true; profile: DashboardPatientProfile };

/**
 * Updates the authenticated patient's profile in both Clerk (firstName/lastName)
 * and the existing Supabase `public.patients` table without creating duplicates.
 */
export async function updateAuthenticatedPatientProfile(input: {
  fullName: string;
  phone: string | null;
}): Promise<UpdatePatientProfileResult> {
  if (typeof window !== "undefined") {
    throw new Error("patient-appointments must only run on the server.");
  }

  if (!isClerkServerConfigured()) {
    return {
      ok: false,
      status: 401,
      error: "Authentication is not configured.",
    };
  }

  const { userId } = await auth();
  if (!userId) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required. Please sign in to update your profile.",
    };
  }

  const user = await currentUser();
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: "Unable to verify your active user account.",
    };
  }

  const { verifiedEmails, primaryVerifiedEmail } = extractVerifiedEmails(user);
  if (!primaryVerifiedEmail) {
    return {
      ok: false,
      status: 401,
      error: "A verified email address is required on your account.",
    };
  }

  if (!getSupabaseAdminConfigStatus().configured) {
    return {
      ok: false,
      status: 503,
      error:
        "Patient profile storage is unavailable right now. Please try again shortly.",
    };
  }

  const adminClient = getSupabaseAdminClient();

  // 1. Update Clerk user profile name cleanly
  const { firstName, lastName } = splitFullName(input.fullName);
  const client = await clerkClient();
  await client.users.updateUser(userId, {
    firstName,
    lastName,
  });

  // 2. Upsert single `public.patients` row linked by verified email / Supabase auth.users
  const existingPatient =
    await fetchPatientRecordByVerifiedEmails(verifiedEmails);

  if (existingPatient) {
    const { error: updateErr } = await adminClient
      .from("patients")
      .update({
        full_name: input.fullName,
        phone: input.phone,
        email: primaryVerifiedEmail,
      })
      .eq("id", existingPatient.id);

    if (updateErr) {
      return {
        ok: false,
        status: 503,
        error: "Unable to save your profile changes to the patient database.",
      };
    }
  } else {
    const supabaseAuthUserId = await resolveOrCreateSupabaseAuthUserId(
      primaryVerifiedEmail,
      input.fullName,
      userId
    );

    const { data: byAuthUser } = await adminClient
      .from("patients")
      .select("id")
      .eq("user_id", supabaseAuthUserId)
      .maybeSingle();

    if (byAuthUser?.id) {
      const { error: updErr } = await adminClient
        .from("patients")
        .update({
          full_name: input.fullName,
          phone: input.phone,
          email: primaryVerifiedEmail,
        })
        .eq("id", byAuthUser.id);
      if (updErr) {
        return {
          ok: false,
          status: 503,
          error: "Unable to update your patient profile record.",
        };
      }
    } else {
      const { error: insErr } = await adminClient.from("patients").insert({
        user_id: supabaseAuthUserId,
        full_name: input.fullName,
        phone: input.phone,
        email: primaryVerifiedEmail,
      });

      if (insErr) {
        return {
          ok: false,
          status: 503,
          error: "Unable to create your patient profile record.",
        };
      }
    }
  }

  return {
    ok: true,
    profile: {
      fullName: input.fullName,
      initials: computeInitials(input.fullName),
      verifiedEmail: primaryVerifiedEmail,
      phone: input.phone,
      avatarUrl: user.hasImage ? user.imageUrl : null,
      memberSince: formatMemberSinceDate(user.createdAt),
    },
  };
}
