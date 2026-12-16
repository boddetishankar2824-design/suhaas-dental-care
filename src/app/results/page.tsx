import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { ResultsContent } from "@/components/ResultsContent";

export const metadata: Metadata = {
  title: "Results & Smile Gallery | Suhaas Dental Care",
  description:
    "Explore interactive before-and-after smile previews across teeth whitening, dental implants, orthodontics, smile makeovers, and restorative dentistry at Suhaas Dental Care.",
};

export default function ResultsPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <ResultsContent />
      </main>
    </div>
  );
}
