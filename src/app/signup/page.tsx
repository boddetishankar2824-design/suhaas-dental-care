import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Navbar } from "@/components/Navbar";
import { PatientSignupContent } from "@/components/PatientSignupContent";
import { CLINIC_INFO } from "@/data/contact";
import { isClerkServerConfigured } from "@/lib/clerk-config";

export const metadata: Metadata = {
  title: "Patient Sign Up | Suhaas Dental Care",
  description:
    "Create your verified patient portal account at Suhaas Dental Care.",
};

async function SignupSessionGate() {
  if (isClerkServerConfigured()) {
    const { userId } = await auth();
    if (userId) {
      redirect("/dashboard");
    }
  }

  return <PatientSignupContent />;
}

export default function SignupPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-white text-[#0c233c]">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <Suspense fallback={<PatientSignupContent />}>
          <SignupSessionGate />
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
