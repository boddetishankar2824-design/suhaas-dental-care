import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { auth, currentUser } from "@clerk/nextjs/server";
import { Navbar } from "@/components/Navbar";
import { CLINIC_INFO } from "@/data/contact";
import { isClerkServerConfigured } from "@/lib/clerk-config";

export const metadata: Metadata = {
  title: "Patient Dashboard | Suhaas Dental Care",
  description: "Authenticated patient portal at Suhaas Dental Care.",
};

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

  return (
    <section className="relative flex-1 bg-gradient-to-b from-[#f4f9fd] via-white to-[#eef6fc] px-5 py-12 text-[#0c233c] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[920px]">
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
                Authenticated via Clerk server session for future patient
                record linking.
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
