import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ClerkAuthProvider } from "@/components/ClerkAuthProvider";
import { SmoothScroll } from "@/components/SmoothScroll";
import { SitePreloader } from "@/components/SitePreloader";
import { DentalChatbot } from "@/components/DentalChatbot";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Suhaas Dental Care | Precision Dentistry & Personalized Care",
  description:
    "Modern dentistry designed around precision, comfort, and results that feel completely natural.",
};

export const viewport: Viewport = {
  themeColor: "#5b86b0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-[#5b86b0] text-white selection:bg-cyan-300/30 selection:text-white overflow-x-clip">
        <ClerkAuthProvider>
          <SitePreloader />
          <SmoothScroll />
          {children}
          <DentalChatbot />
        </ClerkAuthProvider>
      </body>
    </html>
  );
}
