import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { ServicesContent } from "@/components/ServicesContent";

export const metadata: Metadata = {
  title: "Services | Suhaas Dental Care",
  description:
    "Explore comprehensive general, cosmetic, restorative, implant, whitening, and orthodontic dental treatments at Suhaas Dental Care.",
};

export default function ServicesPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <ServicesContent />
      </main>
    </div>
  );
}
