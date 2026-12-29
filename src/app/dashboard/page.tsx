import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { auth, currentUser } from "@clerk/nextjs/server";
import { Navbar } from "@/components/Navbar";
import { formatIsoDateReadable } from "@/data/appointment";
import { CLINIC_INFO } from "@/data/contact";
import {
  escapeSqlLikePattern,
  normalizeEmail,
} from "@/lib/appointment-validation";
import { isClerkServerConfigured } from "@/lib/clerk-config";
import {
  getSupabaseAdminClient,
  getSupabaseAdminConfigStatus,
} from "@/lib/supabase-admin";

export const metadata: Metadata = {
  title: "Patient Dashboard | Suhaas Dental Care",
  description: "Authenticated patient portal at Suhaas Dental Care.",
};

interface DashboardAppointment {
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

const ACTIVE_STATUSES = new Set(["pending", "confirmed"]);

function getStatusBadgeStyle(status: string): {
  label: string;
  classes: string;
  dot: string;
} {
  switch (status) {
    case "confirmed":
      return {
        label: "Confirmed",
        classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dot: "bg-emerald-500",
      };
    case "pending":
      return {
        label: "Pending Confirmation",
        classes: "border-amber-200 bg-amber-50 text-amber-800",
        dot: "bg-amber-500",
      };
    case "rescheduled":
      return {
        label: "Rescheduled",
        classes: "border-sky-200 bg-sky-50 text-sky-800",
        dot: "bg-sky-500",
      };
    case "completed":
      return {
        label: "Completed",
        classes: "border-slate-200 bg-slate-100 text-slate-700",
        dot: "bg-slate-500",
      };
    case "cancelled":
      return {
        label: "Cancelled",
        classes: "border-rose-200 bg-rose-50 text-rose-700",
        dot: "bg-rose-500",
      };
    default:
      return {
        label: status,
        classes: "border-slate-200 bg-slate-50 text-slate-700",
        dot: "bg-slate-400",
      };
  }
}

async function AuthenticatedDashboardContent() {
  if (!isClerkServerConfigured()) {
    redirect("/login");
  }

  const { userId } = await auth();
  if (!userId) {
    redirect("/login");
  }

  const user = await currentUser();
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    "Patient";
  const primaryEmail =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses?.[0]?.emailAddress ??
    "Verified Email";

  const verifiedEmails = Array.from(
    new Set(
      [
        ...(user?.emailAddresses ?? [])
          .filter((entry) => entry.verification?.status === "verified")
          .map((entry) => normalizeEmail(entry.emailAddress)),
        ...(user?.primaryEmailAddress?.verification?.status === "verified"
          ? [normalizeEmail(user.primaryEmailAddress.emailAddress)]
          : []),
      ].filter(Boolean)
    )
  );

  let appointments: DashboardAppointment[] = [];
  let appointmentsError: string | null = null;

  if (verifiedEmails.length > 0 && getSupabaseAdminConfigStatus().configured) {
    const adminClient = getSupabaseAdminClient();
    const query = adminClient
      .from("appointments")
      .select(
        "id, full_name, phone, email, treatment, preferred_date, preferred_time, notes, doctor_name, status, created_at"
      )
      .order("preferred_date", { ascending: true })
      .order("created_at", { ascending: false });

    const { data, error } =
      verifiedEmails.length === 1
        ? await query.ilike("email", escapeSqlLikePattern(verifiedEmails[0]))
        : await query.or(
            verifiedEmails
              .map(
                (em) =>
                  `email.ilike."${escapeSqlLikePattern(em).replace(/"/g, "")}"`
              )
              .join(",")
          );

    if (error) {
      appointmentsError =
        "Unable to load your appointments right now. Please refresh or call 094923 44288.";
    } else {
      const verifiedSet = new Set(verifiedEmails);
      appointments = ((data ?? []) as DashboardAppointment[])
        .filter((row) => row.email && verifiedSet.has(normalizeEmail(row.email)))
        .sort((a, b) => {
          const aActive = ACTIVE_STATUSES.has(a.status) ? 0 : 1;
          const bActive = ACTIVE_STATUSES.has(b.status) ? 0 : 1;
          if (aActive !== bActive) return aActive - bActive;
          return b.created_at.localeCompare(a.created_at);
        });
    }
  }

  const activeAppointments = appointments.filter((item) =>
    ACTIVE_STATUSES.has(item.status)
  );
  const pastAppointments = appointments.filter(
    (item) => !ACTIVE_STATUSES.has(item.status)
  );

  return (
    <section className="relative flex-1 bg-gradient-to-b from-[#f4f9fd] via-white to-[#eef6fc] px-5 py-12 text-[#0c233c] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[920px] space-y-6">
        <div className="rounded-[28px] border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-10 shadow-[0_24px_70px_rgba(14,47,82,0.08)]">
          <div className="flex flex-col justify-between gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Verified Session Active
              </div>
              <h1 className="mt-3 text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] text-[#0a233f]">
                Welcome, {displayName}
              </h1>
              <p className="mt-1 text-[14.5px] text-slate-500">{primaryEmail}</p>
            </div>

            <SignOutButton redirectUrl="/">
              <button
                type="button"
                className="inline-flex cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0a233f] shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                Sign Out
              </button>
            </SignOutButton>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Clerk Account Reference
              </p>
              <p className="mt-2 break-all font-mono text-[13px] font-medium text-[#0c5d87]">
                {userId}
              </p>
              <p className="mt-2 text-[12.5px] text-slate-500">
                Matched securely against appointments booked with your verified
                email address.
              </p>
            </div>

            <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0c5d87]">
                Clinic Consultation
              </p>
              <p className="mt-2 text-[15px] font-semibold text-[#0a233f]">
                {CLINIC_INFO.doctor}
              </p>
              <p className="mt-1 text-[13px] text-slate-600">
                {CLINIC_INFO.specialization}
              </p>
              <Link
                href="/book-appointment"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0e3f69] to-[#0891b2] px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5"
              >
                Book an Appointment
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Matched Appointments Section */}
        <div className="rounded-[28px] border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-10 shadow-[0_24px_70px_rgba(14,47,82,0.08)]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0c5d87]">
                Your Clinic Schedule
              </p>
              <h2 className="mt-1 text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[#0a233f]">
                Your Appointments
              </h2>
            </div>
            {activeAppointments.length > 0 && (
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-[12px] font-semibold text-[#0b5c80]">
                {activeAppointments.length} Active{" "}
                {activeAppointments.length === 1 ? "Appointment" : "Appointments"}
              </span>
            )}
          </div>

          {appointmentsError ? (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-[13.5px] text-rose-800"
            >
              {appointmentsError}
            </div>
          ) : appointments.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-6 text-center">
              <p className="text-[15.5px] font-semibold text-[#0a233f]">
                No appointments found for {primaryEmail}
              </p>
              <p className="mx-auto mt-1.5 max-w-[460px] text-[13.5px] leading-[1.6] text-slate-500">
                When you book an appointment using this email address, your
                scheduled date, time, treatment, and confirmation status will
                appear here automatically.
              </p>
              <Link
                href="/book-appointment"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] to-[#0891b2] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5"
              >
                Schedule Your Visit
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {activeAppointments.length > 0 && (
                <div className="space-y-4">
                  {activeAppointments.map((appt) => {
                    const badge = getStatusBadgeStyle(appt.status);
                    return (
                      <article
                        key={appt.id}
                        data-appointment-card
                        className="rounded-2xl border border-sky-200/90 bg-gradient-to-br from-[#f4fafe] to-white p-5 sm:p-6 shadow-[0_10px_28px_rgba(14,47,82,0.06)]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-100 pb-4">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0c5d87]">
                              {appt.doctor_name}
                            </p>
                            <h3 className="mt-1 text-[19px] font-semibold text-[#0a233f]">
                              {appt.treatment}
                            </h3>
                          </div>
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] font-semibold ${badge.classes}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                            />
                            {badge.label}
                          </span>
                        </div>

                        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-[13.5px]">
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                              Preferred Date
                            </dt>
                            <dd className="mt-1 font-semibold text-[#0a233f]">
                              {formatIsoDateReadable(appt.preferred_date)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                              Preferred Time
                            </dt>
                            <dd className="mt-1 font-semibold text-[#0a233f]">
                              {appt.preferred_time}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                              Patient Name
                            </dt>
                            <dd className="mt-1 font-medium text-slate-700">
                              {appt.full_name}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                              Phone
                            </dt>
                            <dd className="mt-1 font-medium text-slate-700">
                              {appt.phone}
                            </dd>
                          </div>
                        </dl>

                        {appt.notes && (
                          <div className="mt-4 rounded-xl border border-slate-100 bg-white px-4 py-3 text-[13px] text-slate-600">
                            <span className="font-semibold text-[#0a233f]">
                              Notes:{" "}
                            </span>
                            {appt.notes}
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-400">
                          <span className="font-mono">
                            Booking ID: {appt.id}
                          </span>
                          <span>
                            Need to reschedule? Call{" "}
                            <a
                              href={CLINIC_INFO.phoneHref}
                              className="font-semibold text-[#0c5d87] hover:underline"
                            >
                              {CLINIC_INFO.phoneDisplay}
                            </a>
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {pastAppointments.length > 0 && (
                <div>
                  <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Past &amp; Cancelled Requests
                  </p>
                  <div className="space-y-3">
                    {pastAppointments.map((appt) => {
                      const badge = getStatusBadgeStyle(appt.status);
                      return (
                        <article
                          key={appt.id}
                          data-appointment-card
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <p className="text-[15px] font-semibold text-[#0a233f]">
                              {appt.treatment}
                            </p>
                            <p className="mt-0.5 text-[13px] text-slate-500">
                              {formatIsoDateReadable(appt.preferred_date)} at{" "}
                              {appt.preferred_time} &bull; {appt.doctor_name}
                            </p>
                          </div>
                          <span
                            className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-[11.5px] font-semibold ${badge.classes}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                            />
                            {badge.label}
                          </span>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function DashboardLoadingFallback() {
  return (
    <section className="flex-1 bg-gradient-to-b from-[#f4f9fd] via-white to-[#eef6fc] px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[920px] rounded-[28px] border border-slate-200/90 bg-white p-8 shadow-[0_24px_70px_rgba(14,47,82,0.08)]">
        <div className="h-6 w-44 animate-pulse rounded-full bg-slate-100" />
        <div className="mt-4 h-9 w-64 animate-pulse rounded-xl bg-slate-100" />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-white text-[#0c233c]">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <Suspense fallback={<DashboardLoadingFallback />}>
          <AuthenticatedDashboardContent />
        </Suspense>
      </main>
      <footer className="border-t border-slate-200/80 bg-[#f8fbfe] px-5 py-7 text-center text-[12.5px] text-slate-500 sm:px-8 lg:px-12">
        <p>
          {CLINIC_INFO.name} &bull; {CLINIC_INFO.doctor} (
          {CLINIC_INFO.specialization}) &bull; {CLINIC_INFO.phoneDisplay}
        </p>
      </footer>
    </div>
  );
}
