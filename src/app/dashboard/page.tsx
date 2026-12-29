import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PatientDashboardShell } from "@/components/PatientDashboardShell";
import { getAuthenticatedPatientDashboardData } from "@/lib/patient-appointments";

export const metadata: Metadata = {
  title: "Patient Dashboard | Suhaas Dental Care",
  description: "Authenticated patient portal at Suhaas Dental Care.",
};

async function AuthenticatedDashboardContent() {
  const result = await getAuthenticatedPatientDashboardData();
  if (!result.authenticated) {
    redirect("/login");
  }

  return (
    <PatientDashboardShell
      patient={result.patient}
      appointments={result.appointments}
      appointmentsError={result.error}
    />
  );
}

function DashboardLoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f5f9fd] via-[#f8fbff] to-[#edf5fc] md:pl-[228px] lg:pl-[272px]">
      <div className="mx-auto max-w-[1120px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10 space-y-6">
        <div className="rounded-[26px] border border-slate-200/90 bg-white p-7 shadow-xs">
          <div className="h-5 w-32 animate-pulse rounded-full bg-slate-100" />
          <div className="mt-3 h-8 w-64 animate-pulse rounded-xl bg-slate-100" />
          <div className="mt-2 h-4 w-48 animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-32 animate-pulse rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-32 animate-pulse rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-32 animate-pulse rounded-2xl bg-white border border-slate-200/80" />
        </div>
        <div className="h-64 animate-pulse rounded-[26px] bg-white border border-slate-200/80" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoadingFallback />}>
      <AuthenticatedDashboardContent />
    </Suspense>
  );
}
