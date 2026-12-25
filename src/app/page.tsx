import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { HeroTransitionSection } from "@/components/HeroTransitionSection";
import { AboutUsContent } from "@/components/AboutUsContent";
import { ServicesContent } from "@/components/ServicesContent";
import { ResultsContent } from "@/components/ResultsContent";
import { ContactContent } from "@/components/ContactContent";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <HeroTransitionSection />
        <AboutUsContent />
        <ServicesContent />
        <ResultsContent />
        <ContactContent />
      </main>
    </div>
  );
}
