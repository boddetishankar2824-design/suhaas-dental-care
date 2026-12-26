import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Navbar } from "@/components/Navbar";
import { PatientLoginContent } from "@/components/PatientLoginContent";
import { CLINIC_INFO } from "@/data/contact";
import { isClerkServerConfigured } from "@/lib/clerk-config";

export const metadata: Metadata = {
  title: "Patient Sign In | Suhaas Dental Care",
  description: "Sign in to your Suhaas Dental Care patient portal.",
};

async function LoginSessionGate() {
  if (isClerkServerConfigured()) {
    const { userId } = await auth();
    if (userId) {
      redirect("/dashboard");
    }
  }

  return <PatientLoginContent />;
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-white text-[#0c233c]">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <Suspense fallback={<PatientLoginContent />}>
          <LoginSessionGate />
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
