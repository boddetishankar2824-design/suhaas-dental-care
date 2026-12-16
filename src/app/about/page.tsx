import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { AboutUsContent } from "@/components/AboutUsContent";

export const metadata: Metadata = {
  title: "About Us | Suhaas Dental Care",
  description:
    "Where advanced dentistry meets thoughtful care. Explore Suhaas Dental Care's patient-first approach, digital precision, and clinical values.",
};

export default function AboutPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <AboutUsContent />
      </main>
    </div>
  );
}
