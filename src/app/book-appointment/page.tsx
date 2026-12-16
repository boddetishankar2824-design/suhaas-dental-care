import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { BookAppointmentContent } from "@/components/BookAppointmentContent";

export const metadata: Metadata = {
  title: "Book Appointment | Suhaas Dental Care",
  description:
    "Schedule your dental consultation with Dr. Sarika Adari (BDS, FAGE) at Suhaas Dental Care, Advanced Cosmetic & Implant Center.",
};

export default function BookAppointmentPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <BookAppointmentContent />
      </main>
    </div>
  );
}
