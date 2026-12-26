import React from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { SsoCallbackContent } from "@/components/SsoCallbackContent";

export const metadata: Metadata = {
  title: "Authenticating | Suhaas Dental Care",
  description: "Completing Google authentication for Suhaas Dental Care.",
};

export default function SsoCallbackPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-white text-[#0c233c]">
      <Navbar />
      <main className="flex-1 flex flex-col">
        <SsoCallbackContent />
      </main>
    </div>
  );
}
