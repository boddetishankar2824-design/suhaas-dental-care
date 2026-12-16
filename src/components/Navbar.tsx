"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Results", href: "/results" },
  { label: "Contact", href: "/contact" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const routeActive =
    pathname === "/about"
      ? "About Us"
      : pathname === "/services"
      ? "Services"
      : pathname === "/results"
      ? "Results"
      : pathname === "/contact"
      ? "Contact"
      : pathname === "/book-appointment"
      ? ""
      : "Home";
  const [clickedState, setClickedState] = useState<{ path: string; label: string } | null>(null);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const activeNav =
    clickedState && clickedState.path === pathname ? clickedState.label : routeActive;
  const mobileOpen = mobileMenuPath === pathname;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    label: string,
    href: string
  ) => {
    setMobileMenuPath(null);
    if (href.startsWith("#")) {
      e.preventDefault();
      setClickedState({ path: pathname, label });
      return;
    }
    setClickedState(null);
    if (href === pathname) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 border-b ${
        scrolled
          ? "bg-[#4d79a4]/72 border-white/20 shadow-[0_8px_30px_rgba(11,36,64,0.16)] backdrop-blur-xl"
          : "bg-[#5682ad]/30 border-white/14 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-[70px] max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-12">
        {/* Left: Brand emblem + wordmark */}
        <Link
          href="/"
          onClick={(e) => handleLinkClick(e, "Home", "/")}
          className="group flex items-center gap-2.5 sm:gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70 rounded-lg py-1"
          aria-label="Suhaas Dental Care Home"
        >
          <span className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-cyan-200/20 blur-md opacity-70 transition-opacity duration-300 group-hover:opacity-100" />
            <svg
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="relative h-7 w-7 sm:h-8 sm:w-8 text-white transition-transform duration-300 group-hover:scale-105"
              aria-hidden="true"
            >
              {/* Outer concentric ring crest */}
              <path
                d="M18 3.5C10.5 3.5 6 8.4 6 15.2C6 22.8 11.4 29.7 18 32.5C24.6 29.7 30 22.8 30 15.2C30 8.4 25.5 3.5 18 3.5Z"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeOpacity="0.92"
              />
              {/* Inner stylized molar silhouette */}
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
          <span className="text-[15.5px] sm:text-[17px] font-medium tracking-[-0.015em] text-white whitespace-nowrap">
            Suhaas Dental Care
          </span>
        </Link>

        {/* Center: Primary navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 lg:gap-9"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeNav === item.label;
            const linkClasses = `group relative py-1.5 text-[13px] lg:text-[13.5px] font-medium tracking-[0.01em] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70 rounded ${
              isActive ? "text-white" : "text-white/80 hover:text-white"
            }`;
            const underline = (
              <span
                className={`pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-gradient-to-r from-cyan-200/40 via-white to-cyan-200/40 transition-all duration-300 ${
                  isActive
                    ? "opacity-90 scale-x-100"
                    : "opacity-0 scale-x-0 group-hover:opacity-75 group-hover:scale-x-100"
                }`}
              />
            );

            return item.href.startsWith("/") ? (
              <Link
                key={item.label}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.label, item.href)}
                aria-current={isActive ? "page" : undefined}
                className={linkClasses}
              >
                {item.label}
                {underline}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.label, item.href)}
                aria-current={isActive ? "page" : undefined}
                className={linkClasses}
              >
                {item.label}
                {underline}
              </a>
            );
          })}
        </nav>

        {/* Right: Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-3">
          <Link
            href="/book-appointment"
            onClick={() => setMobileMenuPath(null)}
            className="hidden sm:inline-flex items-center justify-center rounded-full bg-[#163a59]/88 px-5 py-2.5 text-[13px] font-medium tracking-[0.01em] text-white border border-white/16 shadow-[0_6px_22px_rgba(11,36,64,0.22),inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-300 hover:bg-[#1b466b] hover:border-cyan-200/40 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(34,211,238,0.22)] active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
          >
            Book Visit
          </Link>

          <button
            type="button"
            onClick={() =>
              setMobileMenuPath((prev) => (prev === pathname ? null : pathname))
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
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
        className={`md:hidden overflow-hidden transition-all duration-300 ease-out ${
          mobileOpen ? "max-h-[420px] opacity-100" : "max-h-0 opacity-0 pointer-events-none"
        }`}
      >
        <div className="border-t border-white/15 bg-[#46729d]/92 backdrop-blur-xl px-5 pb-6 pt-4">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive = activeNav === item.label;
              const mobileClasses = `flex items-center justify-between rounded-xl px-4 py-3 text-[15px] font-medium transition-colors ${
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`;

              return item.href.startsWith("/") ? (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.label, item.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={mobileClasses}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-200 shadow-[0_0_8px_#a5f3fc]" />
                  )}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.label, item.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={mobileClasses}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-200 shadow-[0_0_8px_#a5f3fc]" />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="mt-4 pt-4 border-t border-white/12">
            <Link
              href="/book-appointment"
              onClick={() => setMobileMenuPath(null)}
              className="flex w-full items-center justify-center rounded-full bg-[#133655] px-5 py-3 text-sm font-medium text-white border border-white/20 shadow-[0_8px_24px_rgba(11,36,64,0.25)] transition-colors hover:bg-[#19476e]"
            >
              Book Visit
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
