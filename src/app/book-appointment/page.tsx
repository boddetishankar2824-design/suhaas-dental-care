import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { BookAppointmentContent } from "@/components/BookAppointmentContent";
import { CLINIC_INFO } from "@/data/contact";

export const metadata: Metadata = {
  title: "Book Appointment | Suhaas Dental Care",
  description:
    "Schedule your dental consultation with Dr. Sarika Adari at Suhaas Dental Care, Advanced Cosmetic & Implant Center in Visakhapatnam.",
};

export default function BookAppointmentPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#112e4b]">
      <Navbar />
      <main className="flex-1">
        <BookAppointmentContent />
      </main>
      <footer className="border-t border-white/14 bg-[#112e4b] px-5 py-7 text-center text-[12.5px] text-white/68 sm:px-8 lg:px-12">
        <p>
          {CLINIC_INFO.name} &bull; {CLINIC_INFO.doctor} ({CLINIC_INFO.specialization}) &bull;{" "}
          {CLINIC_INFO.phoneDisplay}
        </p>
      </footer>
    </div>
  );
}
