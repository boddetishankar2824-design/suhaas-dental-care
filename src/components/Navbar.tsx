"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Show, SignOutButton } from "@clerk/nextjs";
import gsap from "gsap";
import { isClerkClientConfigured } from "@/lib/clerk-config";
import { scrollToSection } from "./SmoothScroll";

const NAV_LINKS = [
  { label: "Home", href: "#home", id: "home" },
  { label: "About", href: "#about", id: "about" },
  { label: "Services", href: "#services", id: "services" },
  { label: "Results", href: "#results", id: "results" },
  { label: "Contact", href: "#contact", id: "contact" },
] as const;

interface NavbarAuthActionsProps {
  variant: "desktop" | "mobile";
  overToothStudy: boolean;
  onNavigate: () => void;
}

function NavbarAuthActions({
  variant,
  overToothStudy,
  onNavigate,
}: NavbarAuthActionsProps) {
  const clerkEnabled = isClerkClientConfigured();

  const outlineDesktopClass = overToothStudy
    ? "hidden sm:inline-flex items-center justify-center rounded-full border border-[#0c2745]/24 bg-white/65 px-4 py-2 text-[12.5px] font-medium tracking-[0.01em] text-[#0b223b] whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0891b2]/55 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
    : "hidden sm:inline-flex items-center justify-center rounded-full border border-white/28 bg-white/8 px-4 py-2 text-[12.5px] font-medium tracking-[0.01em] text-white whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-200/60 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80";

  const filledDesktopClass = overToothStudy
    ? "hidden sm:inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#0d5a8a] to-[#0891b2] px-4 py-2 text-[12.5px] font-semibold tracking-[0.01em] text-white whitespace-nowrap shadow-[0_6px_18px_rgba(8,145,178,0.24)] transition-all duration-300 hover:-translate-y-0.5 hover:from-[#0e6b9b] hover:to-[#0ea5e9] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
    : "hidden sm:inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#06b6d4] px-4 py-2 text-[12.5px] font-semibold tracking-[0.01em] text-white whitespace-nowrap shadow-[0_6px_20px_rgba(6,182,212,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_10px_24px_rgba(34,211,238,0.34)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80";

  const dashboardDesktopClass = overToothStudy
    ? "hidden sm:inline-flex items-center justify-center rounded-full border border-[#0891b2]/38 bg-sky-50 px-4 py-2 text-[12.5px] font-semibold tracking-[0.01em] text-[#0c5d87] whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
    : "hidden sm:inline-flex items-center justify-center rounded-full border border-cyan-300/45 bg-cyan-400/14 px-4 py-2 text-[12.5px] font-semibold tracking-[0.01em] text-white whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-200 hover:bg-cyan-400/22 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80";

  const signedOutContent =
    variant === "desktop" ? (
      <>
        <Link href="/login" onClick={onNavigate} className={outlineDesktopClass}>
          Sign In
        </Link>
        <Link href="/signup" onClick={onNavigate} className={filledDesktopClass}>
          Sign Up
        </Link>
      </>
    ) : (
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href="/login"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center justify-center rounded-full border border-white/28 bg-white/8 px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/15"
        >
          Sign In
        </Link>
        <Link
          href="/signup"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#06b6d4] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_6px_18px_rgba(6,182,212,0.28)] transition-all hover:brightness-110"
        >
          Sign Up
        </Link>
      </div>
    );

  const signedInContent =
    variant === "desktop" ? (
      <>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className={dashboardDesktopClass}
        >
          Dashboard
        </Link>
        <SignOutButton redirectUrl="/">
          <button
            type="button"
            onClick={onNavigate}
            className={`${outlineDesktopClass} cursor-pointer`}
          >
            Sign Out
          </button>
        </SignOutButton>
      </>
    ) : (
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center justify-center rounded-full border border-cyan-300/45 bg-cyan-400/15 px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-cyan-400/24"
        >
          Dashboard
        </Link>
        <SignOutButton redirectUrl="/">
          <button
            type="button"
            onClick={onNavigate}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full border border-white/28 bg-white/8 px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/15"
          >
            Sign Out
          </button>
        </SignOutButton>
      </div>
    );

  if (!clerkEnabled) {
    return signedOutContent;
  }

  return (
    <>
      <Show when="signed-out">{signedOutContent}</Show>
      <Show when="signed-in">{signedInContent}</Show>
    </>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const isLightBackdropRoute =
    pathname === "/signup" ||
    pathname === "/login" ||
    pathname === "/dashboard" ||
    pathname === "/sso-callback";
  const headerRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<string>(isHomePage ? "home" : "");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overToothStudy, setOverToothStudy] = useState(false);

  // Subtle initial GSAP entrance for navbar items (Strict Mode safe via gsap.context)
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from("[data-nav-animate]", {
          y: -10,
          opacity: 0,
          duration: 0.55,
          stagger: 0.05,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }, header);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  // Scroll-spy across all SPA sections on homepage + scrolled navbar glass tint
  useEffect(() => {
    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      setScrolled(window.scrollY > 12);

      if (!isHomePage) {
        setOverToothStudy(false);
        setActiveId("");
        return;
      }

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const toothStudy = document.querySelector<HTMLElement>("[data-tooth-study]");
      const toothRect = toothStudy?.getBoundingClientRect();
      setOverToothStudy(
        Boolean(
          !prefersReduced &&
            toothRect &&
            toothRect.top <= 42 &&
            toothRect.bottom > 70
        )
      );

      // Determine active section based on sticky navbar clearance (140px)
      const checkLine = 140;
      let current = "home";
      for (const item of NAV_LINKS) {
        const section = document.getElementById(item.id);
        if (!section) continue;
        const rect = section.getBoundingClientRect();
        if (rect.top <= checkLine) {
          current = item.id;
        }
      }

      // Highlight Contact when scrolled to the very bottom of the page
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24
      ) {
        current = "contact";
      }

      setActiveId(current);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateScrollState);
      }
    };

    updateScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHomePage]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleSectionClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    setMobileOpen(false);
    if (!isHomePage) return;
    e.preventDefault();
    setActiveId(id);
    scrollToSection(id);
  };

  const resolveHref = (item: (typeof NAV_LINKS)[number]) => {
    if (isHomePage) return item.href;
    return item.id === "home" ? "/" : `/#${item.id}`;
  };

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-50 w-full transition-colors duration-500 border-b ${
        overToothStudy
          ? "bg-[#eaeef2]/82 border-[#0c2745]/10 shadow-[0_6px_24px_rgba(11,36,64,0.08)] backdrop-blur-xl"
          : scrolled || isLightBackdropRoute
            ? "bg-[#1a436e]/94 border-white/20 shadow-[0_8px_30px_rgba(11,36,64,0.22)] backdrop-blur-xl"
            : "bg-[#5682ad]/30 border-white/14 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-[70px] max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-12">
        {/* Left: Brand emblem + wordmark */}
        <Link
          data-nav-animate
          href="/"
          onClick={(e) => handleSectionClick(e, "home")}
          className="group flex items-center gap-2.5 sm:gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70 rounded-lg py-1"
          aria-label="Suhaas Dental Care Home"
        >
          <span className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center">
            <span
              className={`absolute inset-0 rounded-full blur-md transition-opacity duration-300 group-hover:opacity-100 ${
                overToothStudy
                  ? "bg-cyan-600/15 opacity-70"
                  : "bg-cyan-200/20 opacity-70"
              }`}
            />
            <svg
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`relative h-7 w-7 sm:h-8 sm:w-8 transition-all duration-500 group-hover:scale-105 ${
                overToothStudy ? "text-[#0b223b]" : "text-white"
              }`}
              aria-hidden="true"
            >
              <path
                d="M18 3.5C10.5 3.5 6 8.4 6 15.2C6 22.8 11.4 29.7 18 32.5C24.6 29.7 30 22.8 30 15.2C30 8.4 25.5 3.5 18 3.5Z"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeOpacity="0.92"
              />
              <path
                d="M13.2 12.1C14.4 11.2 16 11.8 18 11.8C20 11.8 21.6 11.2 22.8 12.1C24.5 13.3 24.8 16.4 23.6 19.3C22.8 21.2 22.2 24.4 20.8 24.6C19.6 24.8 19.1 21.4 18 21.4C16.9 21.4 16.4 24.8 15.2 24.6C13.8 24.4 13.2 21.2 12.4 19.3C11.2 16.4 11.5 13.3 13.2 12.1Z"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.95"
              />
            </svg>
          </span>
          <span
            className={`text-[15.5px] sm:text-[17px] font-medium tracking-[-0.015em] whitespace-nowrap transition-colors duration-500 ${
              overToothStudy ? "text-[#0b223b]" : "text-white"
            }`}
          >
            Suhaas Dental Care
          </span>
        </Link>

        {/* Center: Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-7"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <Link
                data-nav-animate
                key={item.id}
                href={resolveHref(item)}
                scroll={isHomePage || item.id === "home"}
                onClick={(e) => handleSectionClick(e, item.id)}
                aria-current={isActive ? "location" : undefined}
                className={`group relative py-1.5 text-[13.5px] font-medium tracking-[0.01em] transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70 rounded ${
                  overToothStudy
                    ? isActive
                      ? "text-[#0b223b]"
                      : "text-[#163a5c]/78 hover:text-[#0b223b]"
                    : isActive
                      ? "text-white"
                      : "text-white/78 hover:text-white"
                }`}
              >
                {item.label}
                <span
                  className={`pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full transition-all duration-300 ${
                    overToothStudy
                      ? "bg-gradient-to-r from-[#0891b2]/50 via-[#0b223b] to-[#0891b2]/50"
                      : "bg-gradient-to-r from-cyan-200/40 via-white to-cyan-200/40"
                  } ${
                    isActive
                      ? "opacity-95 scale-x-100"
                      : "opacity-0 scale-x-0 group-hover:opacity-75 group-hover:scale-x-100"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Right: Auth Actions + Mobile Toggle */}
        <div data-nav-animate className="flex items-center gap-2 sm:gap-2.5">
          <NavbarAuthActions
            variant="desktop"
            overToothStudy={overToothStudy}
            onNavigate={() => setMobileOpen(false)}
          />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className={`inline-flex lg:hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80 ${
              overToothStudy
                ? "border-[#0c2745]/18 bg-[#0c2745]/8 text-[#0b223b] hover:bg-[#0c2745]/14"
                : "border-white/20 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              {mobileOpen ? (
                <>
                  <path d="M6 6L18 18" />
                  <path d="M18 6L6 18" />
                </>
              ) : (
                <>
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      <div
        id="mobile-navigation"
        className={`lg:hidden absolute inset-x-0 top-full overflow-hidden transition-all duration-300 ease-out ${
          mobileOpen ? "max-h-[580px] opacity-100" : "max-h-0 opacity-0 pointer-events-none"
        }`}
      >
        <div className="border-t border-white/15 bg-[#1b4670]/94 backdrop-blur-xl px-5 pb-6 pt-4">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <Link
                  key={item.id}
                  href={resolveHref(item)}
                  scroll={isHomePage || item.id === "home"}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  aria-current={isActive ? "location" : undefined}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-medium transition-colors ${
                    isActive
                      ? "bg-white/16 text-white"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-200 shadow-[0_0_8px_#a5f3fc]" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 pt-4 border-t border-white/12 flex flex-col gap-2.5">
            <NavbarAuthActions
              variant="mobile"
              overToothStudy={false}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
