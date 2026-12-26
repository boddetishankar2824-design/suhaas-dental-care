import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { HeroTransitionSection } from "@/components/HeroTransitionSection";
import { AboutUsContent } from "@/components/AboutUsContent";
import { ToothRotationSection } from "@/components/ToothRotationSection";
import { ServicesContent } from "@/components/ServicesContent";
import { ResultsContent } from "@/components/ResultsContent";
import { BookAppointmentContent } from "@/components/BookAppointmentContent";
import { ContactContent } from "@/components/ContactContent";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <HeroTransitionSection />
        <AboutUsContent />
        <ToothRotationSection />
        <ServicesContent />
        <ResultsContent />
        <BookAppointmentContent embedded />
        <ContactContent />
      </main>
    </div>
  );
}
