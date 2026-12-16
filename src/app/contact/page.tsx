import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { ContactContent } from "@/components/ContactContent";

export const metadata: Metadata = {
  title: "Contact Us | Suhaas Dental Care",
  description:
    "Visit or contact Suhaas Dental Care (Dr. Sarika Adari, BDS, FAGE) at 46-5-1, Puli Vari Street, Dondaparthy, Railway New Colony, Visakhapatnam. Call 094923 44288.",
};

export default function ContactPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <ContactContent />
      </main>
    </div>
  );
}
