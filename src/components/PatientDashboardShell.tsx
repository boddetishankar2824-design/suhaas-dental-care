"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import gsap from "gsap";
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  Hourglass,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Pencil,
  Phone,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  User,
  X,
} from "lucide-react";
import {
  formatIsoDateReadable,
  type DashboardAppointmentItem,
  type DashboardPatientProfile,
} from "@/data/appointment";
import { CLINIC_INFO } from "@/data/contact";
import { isClerkClientConfigured } from "@/lib/clerk-config";

export type DashboardSectionId =
  | "overview"
  | "appointments"
  | "profile"
  | "support";

type AppointmentFilterTab = "upcoming" | "past" | "all";

interface PatientDashboardShellProps {
  patient: DashboardPatientProfile;
  appointments: DashboardAppointmentItem[];
  appointmentsError: string | null;
}

function getStatusBadge(status: string): {
  label: string;
  explanation: string;
  classes: string;
  dot: string;
} {
  switch (status) {
    case "confirmed":
      return {
        label: "Confirmed",
        explanation: "Your appointment has been confirmed.",
        classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dot: "bg-emerald-500",
      };
    case "pending":
      return {
        label: "Pending",
        explanation: "Your appointment is awaiting clinic confirmation.",
        classes: "border-amber-200 bg-amber-50 text-amber-800",
        dot: "bg-amber-500",
      };
    case "rescheduled":
      return {
        label: "Rescheduled",
        explanation: "This appointment has been rescheduled.",
        classes: "border-sky-200 bg-sky-50 text-sky-800",
        dot: "bg-sky-500",
      };
    case "completed":
      return {
        label: "Completed",
        explanation: "This appointment has been completed.",
        classes: "border-slate-200 bg-slate-100 text-slate-700",
        dot: "bg-slate-500",
      };
    case "cancelled":
      return {
        label: "Cancelled",
        explanation: "This appointment has been cancelled.",
        classes: "border-rose-200 bg-rose-50 text-rose-700",
        dot: "bg-rose-500",
      };
    default:
      return {
        label: status,
        explanation: "Appointment status recorded by clinic.",
        classes: "border-slate-200 bg-slate-50 text-slate-700",
        dot: "bg-slate-400",
      };
  }
}

function AppointmentCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-2">
          <div className="h-3 w-28 animate-pulse rounded-full bg-slate-100" />
          <div className="h-5 w-44 animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="h-6 w-24 animate-pulse rounded-full bg-slate-100" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
      </div>
    </div>
  );
}

function BrandToothLogo() {
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-300/35 bg-gradient-to-br from-[#0284c7]/40 to-[#0c355e] text-cyan-100 shadow-[0_4px_14px_rgba(6,182,212,0.25)]">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5 text-white"
        aria-hidden="true"
      >
        <path
          d="M18 3.5C10.5 3.5 6 8.4 6 15.2C6 22.8 11.4 29.7 18 32.5C24.6 29.7 30 22.8 30 15.2C30 8.4 25.5 3.5 18 3.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeOpacity="0.92"
        />
        <path
          d="M13.2 12.1C14.4 11.2 16 11.8 18 11.8C20 11.8 21.6 11.2 22.8 12.1C24.5 13.3 24.8 16.4 23.6 19.3C22.8 21.2 22.2 24.4 20.8 24.6C19.6 24.8 19.1 21.4 18 21.4C16.9 21.4 16.4 24.8 15.2 24.6C13.8 24.4 13.2 21.2 12.4 19.3C11.2 16.4 11.5 13.3 13.2 12.1Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function PatientDashboardShell({
  patient: initialPatient,
  appointments: initialAppointments,
  appointmentsError: initialAppointmentsError,
}: PatientDashboardShellProps) {
  const [activeTab, setActiveTab] = useState<DashboardSectionId>("overview");
  const [appointmentFilter, setAppointmentFilter] =
    useState<AppointmentFilterTab>("upcoming");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);

  const [patient, setPatient] =
    useState<DashboardPatientProfile>(initialPatient);
  const [appointments, setAppointments] =
    useState<DashboardAppointmentItem[]>(initialAppointments);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(
    initialAppointmentsError
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  // My Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileFullNameInput, setProfileFullNameInput] = useState(
    initialPatient.fullName
  );
  const [profilePhoneInput, setProfilePhoneInput] = useState(
    initialPatient.phone ?? ""
  );
  const [profileFieldErrors, setProfileFieldErrors] = useState<{
    fullName?: string;
    phone?: string;
  }>({});
  const [profileSaveState, setProfileSaveState] = useState<{
    saving: boolean;
    success: string | null;
    error: string | null;
  }>({ saving: false, success: null, error: null });

  const sidebarRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const clerkConfigured = isClerkClientConfigured();

  const startEditingProfile = () => {
    setProfileFullNameInput(patient.fullName);
    setProfilePhoneInput(patient.phone ?? "");
    setProfileFieldErrors({});
    setProfileSaveState({ saving: false, success: null, error: null });
    setIsEditingProfile(true);
  };

  const cancelEditingProfile = () => {
    setProfileFullNameInput(patient.fullName);
    setProfilePhoneInput(patient.phone ?? "");
    setProfileFieldErrors({});
    setProfileSaveState((prev) => ({ ...prev, saving: false, error: null }));
    setIsEditingProfile(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileSaveState.saving) return;

    const cleanName = profileFullNameInput.trim().replace(/\s+/g, " ");
    const cleanPhone = profilePhoneInput.trim();
    const nextErrors: { fullName?: string; phone?: string } = {};

    if (
      cleanName.length < 2 ||
      cleanName.length > 100 ||
      !/[a-zA-Z]{2,}/.test(cleanName.replace(/[^a-zA-Z]/g, ""))
    ) {
      nextErrors.fullName =
        "Please enter a valid full name (at least 2 characters).";
    }

    if (cleanPhone.length > 0) {
      const digits = cleanPhone.replace(/\D/g, "");
      if (
        cleanPhone.length > 30 ||
        /[a-zA-Z]/.test(cleanPhone) ||
        digits.length < 10 ||
        digits.length > 13
      ) {
        nextErrors.phone =
          "Please enter a valid 10-to-13 digit phone number (or leave blank).";
      }
    }

    if (nextErrors.fullName || nextErrors.phone) {
      setProfileFieldErrors(nextErrors);
      return;
    }

    setProfileFieldErrors({});
    setProfileSaveState({ saving: true, success: null, error: null });

    try {
      const response = await fetch("/api/dashboard/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          fullName: cleanName,
          phone: cleanPhone,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        success?: boolean;
        profile?: DashboardPatientProfile;
        message?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.success || !data.profile) {
        setProfileSaveState({
          saving: false,
          success: null,
          error:
            data?.error ||
            "Unable to update your profile right now. Please try again.",
        });
        return;
      }

      setPatient(data.profile);
      setProfileFullNameInput(data.profile.fullName);
      setProfilePhoneInput(data.profile.phone ?? "");
      setIsEditingProfile(false);
      setProfileSaveState({
        saving: false,
        success: data.message || "Your profile has been updated.",
        error: null,
      });
    } catch {
      setProfileSaveState({
        saving: false,
        success: null,
        error:
          "Network error while saving your profile. Please check your connection and retry.",
      });
    }
  };

  const handleRefreshAppointments = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setAppointmentsError(null);

    try {
      const response = await fetch("/api/dashboard/appointments", {
        method: "GET",
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as {
        success?: boolean;
        patient?: DashboardPatientProfile;
        appointments?: DashboardAppointmentItem[];
        error?: string;
      } | null;

      if (!response.ok || !data?.success || !Array.isArray(data.appointments)) {
        setAppointmentsError(
          data?.error ||
            "Unable to refresh your appointments right now. Please try again."
        );
        return;
      }

      if (data.patient) setPatient(data.patient);
      setAppointments(data.appointments);
    } catch {
      setAppointmentsError(
        "Network error while loading your appointments. Please check your connection and retry."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const upcomingAppointments = appointments.filter((item) => item.isUpcoming);
  const pastAppointments = appointments.filter((item) => !item.isUpcoming);
  const nextUpcomingAppointment = upcomingAppointments[0] ?? null;

  const totalCount = appointments.length;
  const upcomingCount = upcomingAppointments.length;
  const pendingCount = appointments.filter(
    (item) => item.status === "pending"
  ).length;

  const recentActivity = (
    pastAppointments.length > 0 ? pastAppointments : appointments.slice(1)
  ).slice(0, 4);

  const filteredAppointments =
    appointmentFilter === "upcoming"
      ? upcomingAppointments
      : appointmentFilter === "past"
      ? pastAppointments
      : appointments;

  // Subtle initial sidebar entrance animation (Strict Mode safe)
  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from("[data-dash-sidebar-item]", {
          x: -10,
          opacity: 0,
          duration: 0.36,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }, sidebar);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  // Subtle view & card reveal whenever active navigation item changes
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          "[data-dash-view]",
          { y: 8, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.32,
            ease: "power2.out",
            clearProps: "transform,opacity",
          }
        );

        const cards = content.querySelectorAll("[data-dash-card]");
        if (cards.length > 0) {
          gsap.fromTo(
            cards,
            { y: 12, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.38,
              stagger: 0.05,
              ease: "power2.out",
              clearProps: "transform,opacity",
            }
          );
        }
      }, content);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, [activeTab]);

  // Close mobile drawer or Sign Out confirmation popup on Escape key
  useEffect(() => {
    if (!mobileDrawerOpen && !signOutModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (signOutModalOpen) setSignOutModalOpen(false);
        else setMobileDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen, signOutModalOpen]);

  const selectTab = (tab: DashboardSectionId) => {
    setActiveTab(tab);
    setMobileDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const mainMenuItems: Array<{
    id: DashboardSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "appointments",
      label: "My Appointments",
      icon: CalendarCheck,
      badge: upcomingCount > 0 ? upcomingCount : undefined,
    },
    { id: "profile", label: "My Profile", icon: User },
  ];

  const renderSidebarNavigation = () => (
    <div className="flex h-full flex-col justify-between px-4 py-5 text-white">
      <div>
        {/* Brand Logo & Name */}
        <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-5">
          <Link
            href="/"
            onClick={() => setMobileDrawerOpen(false)}
            className="group flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <BrandToothLogo />
            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-white group-hover:text-cyan-100 transition-colors">
                {CLINIC_INFO.name}
              </p>
              <p className="text-[11px] font-medium tracking-[0.06em] text-cyan-200/75">
                Patient Portal
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex md:hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* MAIN MENU */}
        <div className="mt-6">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cyan-200/60">
            Main Menu
          </p>
          <nav aria-label="Dashboard Main Menu" className="mt-2.5 space-y-1">
            {mainMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  data-dash-sidebar-item
                  type="button"
                  onClick={() => selectTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-400/22 to-sky-400/12 text-white border border-cyan-300/35 shadow-[0_6px_18px_rgba(6,182,212,0.16)]"
                      : "border border-transparent text-white/75 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive
                          ? "text-cyan-200"
                          : "text-white/60 group-hover:text-cyan-200"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? "bg-cyan-300/25 text-cyan-100"
                          : "bg-white/12 text-white/80"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* ADDITIONAL */}
        <div className="mt-7">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cyan-200/60">
            Additional
          </p>
          <nav aria-label="Dashboard Additional Menu" className="mt-2.5 space-y-1">
            <button
              data-dash-sidebar-item
              type="button"
              onClick={() => selectTab("support")}
              aria-current={activeTab === "support" ? "page" : undefined}
              className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                activeTab === "support"
                  ? "bg-gradient-to-r from-cyan-400/22 to-sky-400/12 text-white border border-cyan-300/35 shadow-[0_6px_18px_rgba(6,182,212,0.16)]"
                  : "border border-transparent text-white/75 hover:bg-white/8 hover:text-white"
              }`}
            >
              <LifeBuoy
                className={`h-4 w-4 shrink-0 transition-colors ${
                  activeTab === "support"
                    ? "text-cyan-200"
                    : "text-white/60 group-hover:text-cyan-200"
                }`}
                aria-hidden="true"
              />
              <span>Help &amp; Support</span>
            </button>

            <button
              data-dash-sidebar-item
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                setSignOutModalOpen(true);
              }}
              className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-transparent px-3.5 py-2.5 text-left text-[13.5px] font-medium text-white/75 transition-all duration-200 hover:bg-rose-500/14 hover:border-rose-300/25 hover:text-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <LogOut
                className="h-4 w-4 shrink-0 text-white/60 group-hover:text-rose-200 transition-colors"
                aria-hidden="true"
              />
              <span>Sign Out</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Bottom Clinic Hours Summary */}
      <div
        data-dash-sidebar-item
        className="mt-6 rounded-2xl border border-white/12 bg-white/[0.05] p-3.5 backdrop-blur-md"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200/85">
          Clinic Hours
        </p>
        <p className="mt-1 text-[12px] leading-[1.45] text-white/75">
          {CLINIC_INFO.hours.days}
        </p>
        <p className="mt-0.5 text-[11.5px] text-white/60">
          {CLINIC_INFO.hours.morning} &bull; {CLINIC_INFO.hours.evening}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f5f9fd] via-[#f8fbff] to-[#edf5fc] text-[#0c233c]">
      {/* Fixed Left Sidebar (Tablet & Desktop) */}
      <aside
        ref={sidebarRef}
        aria-label="Patient Dashboard Navigation"
        className="hidden md:block md:fixed md:inset-y-0 md:left-0 md:z-30 md:w-[228px] lg:w-[272px] bg-gradient-to-b from-[#0b233f] via-[#0e2d50] to-[#091c34] border-r border-[#184472]/60 shadow-[8px_0_32px_rgba(8,24,44,0.12)]"
      >
        {renderSidebarNavigation()}
      </aside>

      {/* Mobile Top Bar (< md) */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl md:hidden">
        <Link
          href="/"
          className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-lg"
        >
          <BrandToothLogo />
          <div>
            <p className="text-[14px] font-semibold tracking-[-0.015em] text-[#0a233f]">
              {CLINIC_INFO.name}
            </p>
            <p className="text-[10.5px] font-medium text-[#0c5d87]">
              Patient Portal
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen((prev) => !prev)}
          aria-expanded={mobileDrawerOpen}
          aria-controls="dashboard-mobile-drawer"
          aria-label={
            mobileDrawerOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0a233f] transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
        >
          {mobileDrawerOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile Navigation Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-[#07182c]/55 backdrop-blur-xs transition-opacity"
          />
          <aside
            id="dashboard-mobile-drawer"
            aria-label="Mobile Dashboard Navigation"
            className="fixed inset-y-0 left-0 z-50 w-[280px] max-w-[84vw] bg-gradient-to-b from-[#0b233f] via-[#0e2d50] to-[#091c34] shadow-[16px_0_48px_rgba(6,22,40,0.45)] overflow-y-auto"
          >
            {renderSidebarNavigation()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="md:pl-[228px] lg:pl-[272px] min-h-screen flex flex-col">
        <div
          ref={contentRef}
          className="flex-1 mx-auto w-full max-w-[1120px] px-4 py-6 pb-24 sm:px-7 sm:py-8 lg:px-10 lg:py-10"
        >
          {appointmentsError && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-[13.5px] text-rose-800"
            >
              <span>{appointmentsError}</span>
              <button
                type="button"
                disabled={isRefreshing}
                onClick={() => void handleRefreshAppointments()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-1.5 text-[12.5px] font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{isRefreshing ? "Retrying..." : "Retry"}</span>
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <div data-dash-view className="space-y-6">
              {/* A. Welcome Section */}
              <section
                data-dash-card
                aria-label="Welcome"
                className="relative overflow-hidden rounded-[26px] border border-slate-200/90 bg-white p-5 sm:p-7 lg:p-8 shadow-[0_18px_50px_rgba(14,47,82,0.06)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-cyan-100/60 blur-3xl"
                />
                <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    {patient.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={patient.avatarUrl}
                        alt={patient.fullName}
                        className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-2xl object-cover border border-sky-200 shadow-sm"
                      />
                    ) : (
                      <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0e3f69] via-[#0c5d87] to-[#0891b2] text-[18px] sm:text-[20px] font-semibold text-white shadow-[0_10px_24px_rgba(8,145,178,0.24)]">
                        {patient.initials}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Verified Patient</span>
                      </div>
                      <h1 className="mt-2 text-[22px] sm:text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#0a233f] break-words">
                        Welcome back, {patient.fullName}
                      </h1>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[13.5px] font-medium text-[#0c5d87] truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{patient.verifiedEmail}</span>
                      </p>
                      <p className="mt-2 max-w-[560px] text-[13.5px] leading-[1.55] text-slate-500">
                        Review your upcoming clinic visits, track confirmation
                        updates, and manage your dental care with {CLINIC_INFO.doctor}.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* B. Statistics Cards */}
              <section
                aria-label="Appointment Statistics"
                className="grid grid-cols-1 gap-4 sm:grid-cols-3"
              >
                <div
                  data-dash-card
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_12px_32px_rgba(14,47,82,0.05)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Total Appointments
                    </p>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-[#0c5d87]">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-[30px] font-semibold tracking-[-0.02em] text-[#0a233f] tabular-nums">
                    {totalCount}
                  </p>
                  <p className="mt-1 text-[12.5px] text-slate-500">
                    All visits associated with your email
                  </p>
                </div>

                <div
                  data-dash-card
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_12px_32px_rgba(14,47,82,0.05)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Upcoming Appointments
                    </p>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-[#0891b2]">
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-[30px] font-semibold tracking-[-0.02em] text-[#0a233f] tabular-nums">
                    {upcomingCount}
                  </p>
                  <p className="mt-1 text-[12.5px] text-slate-500">
                    Active scheduled visits ahead
                  </p>
                </div>

                <div
                  data-dash-card
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_12px_32px_rgba(14,47,82,0.05)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Pending Confirmations
                    </p>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <Hourglass className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-[30px] font-semibold tracking-[-0.02em] text-[#0a233f] tabular-nums">
                    {pendingCount}
                  </p>
                  <p className="mt-1 text-[12.5px] text-slate-500">
                    Awaiting clinic confirmation
                  </p>
                </div>
              </section>

              {/* C. Next Upcoming Appointment Highlight + D. Recent Activity */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section
                  data-dash-card
                  aria-label="Upcoming Appointment"
                  className="lg:col-span-7 rounded-[26px] border border-sky-200/80 bg-gradient-to-br from-[#0d2d4e] via-[#103860] to-[#0a2440] p-6 sm:p-7 text-white shadow-[0_22px_54px_rgba(11,36,64,0.2)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/14 pb-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-200/90">
                        Next Upcoming Visit
                      </p>
                      <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.015em] text-white">
                        {nextUpcomingAppointment
                          ? nextUpcomingAppointment.treatment
                          : "No Upcoming Appointments"}
                      </h2>
                    </div>

                    {nextUpcomingAppointment && (
                      <span
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11.5px] font-semibold ${
                          getStatusBadge(nextUpcomingAppointment.status).classes
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            getStatusBadge(nextUpcomingAppointment.status).dot
                          }`}
                        />
                        {getStatusBadge(nextUpcomingAppointment.status).label}
                      </span>
                    )}
                  </div>

                  {nextUpcomingAppointment ? (
                    <div className="mt-5 space-y-5">
                      <p className="rounded-xl border border-cyan-300/20 bg-white/[0.06] px-4 py-2.5 text-[13px] text-cyan-100">
                        {getStatusBadge(nextUpcomingAppointment.status).explanation}
                      </p>

                      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-[14px]">
                        <div className="rounded-2xl border border-white/12 bg-white/[0.06] p-4">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200/75">
                            Doctor
                          </dt>
                          <dd className="mt-1.5 flex items-center gap-2 font-semibold text-white">
                            <Stethoscope
                              className="h-4 w-4 text-cyan-300 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{nextUpcomingAppointment.doctorName}</span>
                          </dd>
                        </div>

                        <div className="rounded-2xl border border-white/12 bg-white/[0.06] p-4">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200/75">
                            Booking Reference
                          </dt>
                          <dd className="mt-1.5 font-mono text-[14px] font-semibold text-cyan-100">
                            {nextUpcomingAppointment.reference}
                          </dd>
                        </div>

                        <div className="rounded-2xl border border-white/12 bg-white/[0.06] p-4">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200/75">
                            Appointment Date
                          </dt>
                          <dd className="mt-1.5 flex items-center gap-2 font-semibold text-white">
                            <CalendarDays
                              className="h-4 w-4 text-cyan-300 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {formatIsoDateReadable(
                                nextUpcomingAppointment.preferredDate
                              )}
                            </span>
                          </dd>
                        </div>

                        <div className="rounded-2xl border border-white/12 bg-white/[0.06] p-4">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200/75">
                            Appointment Time
                          </dt>
                          <dd className="mt-1.5 flex items-center gap-2 font-semibold text-white">
                            <Clock
                              className="h-4 w-4 text-cyan-300 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{nextUpcomingAppointment.preferredTime}</span>
                          </dd>
                        </div>
                      </dl>

                      {nextUpcomingAppointment.notes && (
                        <div className="rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-[13px] text-cyan-50/90">
                          <span className="font-semibold text-white">Notes: </span>
                          {nextUpcomingAppointment.notes}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[12.5px] text-cyan-100/80">
                        <span>
                          Need assistance? Call{" "}
                          <a
                            href={CLINIC_INFO.phoneHref}
                            className="font-semibold text-white underline-offset-2 hover:underline"
                          >
                            {CLINIC_INFO.phoneDisplay}
                          </a>
                        </span>
                        <button
                          type="button"
                          onClick={() => selectTab("appointments")}
                          className="cursor-pointer font-semibold text-cyan-200 hover:text-white transition-colors"
                        >
                          View full schedule &rarr;
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 rounded-2xl border border-white/12 bg-white/[0.05] p-6 text-center">
                      <p className="text-[14.5px] text-white/85">
                        You do not have any upcoming dental appointments scheduled right now.
                      </p>
                      {appointments.length === 0 ? (
                        <Link
                          href="/book-appointment"
                          className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0c2745] transition-colors hover:bg-cyan-50"
                        >
                          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                          <span>Book an Appointment</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => selectTab("appointments")}
                          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0c2745] transition-colors hover:bg-cyan-50"
                        >
                          <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                          <span>View Appointment History</span>
                        </button>
                      )}
                    </div>
                  )}
                </section>

                {/* D. Recent Appointment Activity */}
                <section
                  data-dash-card
                  aria-label="Recent Appointment Activity"
                  className="lg:col-span-5 rounded-[26px] border border-slate-200/90 bg-white p-6 shadow-[0_18px_50px_rgba(14,47,82,0.06)] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0c5d87]">
                          History
                        </p>
                        <h2 className="mt-0.5 text-[18px] font-semibold text-[#0a233f]">
                          Recent Activity
                        </h2>
                      </div>
                      {appointments.length > 0 && (
                        <button
                          type="button"
                          onClick={() => selectTab("appointments")}
                          className="cursor-pointer text-[12.5px] font-semibold text-[#0c5d87] hover:text-[#0891b2] transition-colors"
                        >
                          View all
                        </button>
                      )}
                    </div>

                    {recentActivity.length === 0 ? (
                      <div className="py-10 text-center">
                        <p className="text-[14px] font-medium text-slate-600">
                          {appointments.length === 1 && nextUpcomingAppointment
                            ? "Your upcoming visit is your only booking so far."
                            : "No previous appointment activity yet."}
                        </p>
                        <p className="mt-1 text-[12.5px] text-slate-400">
                          Completed, cancelled, and additional appointments will show here.
                        </p>
                      </div>
                    ) : (
                      <ul className="mt-4 space-y-3">
                        {recentActivity.map((item) => {
                          const badge = getStatusBadge(item.status);
                          return (
                            <li
                              key={item.id}
                              className="rounded-2xl border border-slate-100 bg-slate-50/75 p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[14px] font-semibold text-[#0a233f]">
                                  {item.treatment}
                                </p>
                                <span
                                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                                  />
                                  {badge.label}
                                </span>
                              </div>
                              <p className="mt-1 text-[12.5px] text-slate-500">
                                {formatIsoDateReadable(item.preferredDate)} &bull;{" "}
                                {item.preferredTime}
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-slate-400">
                                Ref: {item.reference}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => selectTab("support")}
                      className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#0c5d87] hover:text-[#0891b2] transition-colors"
                    >
                      <HelpCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Need help with a booking?</span>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === "appointments" && (
            <div data-dash-view className="space-y-6">
              <div
                data-dash-card
                className="flex flex-col justify-between gap-4 rounded-[26px] border border-slate-200/90 bg-white p-6 sm:flex-row sm:items-center shadow-[0_18px_50px_rgba(14,47,82,0.06)]"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0c5d87]">
                    Clinic Schedule
                  </p>
                  <h1 className="mt-1 text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#0a233f]">
                    My Appointments
                  </h1>
                  <p className="mt-1 text-[13.5px] text-slate-500">
                    Viewing appointments linked to{" "}
                    <span className="font-medium text-[#0a233f]">
                      {patient.verifiedEmail}
                    </span>
                    .
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={() => void handleRefreshAppointments()}
                  className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-[13px] font-semibold text-[#0a233f] transition-colors hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#0c5d87] ${
                      isRefreshing ? "animate-spin" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
                </button>
              </div>

              {isRefreshing ? (
                <div className="space-y-4">
                  <AppointmentCardSkeleton />
                  <AppointmentCardSkeleton />
                </div>
              ) : appointments.length === 0 ? (
                <div
                  data-dash-card
                  className="rounded-[26px] border border-slate-200/90 bg-white p-8 sm:p-12 text-center shadow-[0_18px_50px_rgba(14,47,82,0.06)]"
                >
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-[#0c5d87]">
                    <CalendarDays className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-[18px] font-semibold text-[#0a233f]">
                    No appointments found
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-[440px] text-[13.5px] leading-[1.6] text-slate-500">
                    You have not booked any appointments with{" "}
                    {patient.verifiedEmail} yet. Book your consultation online and
                    your confirmation status will appear here.
                  </p>
                  <Link
                    href="/book-appointment"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] to-[#0891b2] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5"
                  >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Book an Appointment</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Appointment Filter Tabs */}
                  <div
                    role="tablist"
                    aria-label="Filter appointments"
                    className="inline-flex flex-wrap gap-2 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs"
                  >
                    {(
                      [
                        {
                          id: "upcoming",
                          label: "Upcoming Appointments",
                          count: upcomingAppointments.length,
                        },
                        {
                          id: "past",
                          label: "Past Appointments",
                          count: pastAppointments.length,
                        },
                        {
                          id: "all",
                          label: "All Appointments",
                          count: appointments.length,
                        },
                      ] as const
                    ).map((tab) => {
                      const active = appointmentFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          type="button"
                          aria-selected={active}
                          onClick={() => setAppointmentFilter(tab.id)}
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition-all ${
                            active
                              ? "bg-[#0e3f69] text-white shadow-xs"
                              : "text-slate-600 hover:bg-slate-50 hover:text-[#0a233f]"
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Filtered Appointments List */}
                  <section
                    data-dash-card
                    aria-label="Appointment List"
                    className="space-y-4"
                  >
                    {filteredAppointments.length === 0 ? (
                      <div className="rounded-[26px] border border-slate-200/90 bg-white p-8 text-center shadow-[0_12px_32px_rgba(14,47,82,0.05)]">
                        <p className="text-[15px] font-semibold text-[#0a233f]">
                          {appointmentFilter === "upcoming"
                            ? "No upcoming appointments scheduled"
                            : "No past appointments found"}
                        </p>
                        <p className="mt-1 text-[13.5px] text-slate-500">
                          Switch tabs above to inspect your other appointment records
                          or contact the clinic for assistance.
                        </p>
                      </div>
                    ) : (
                      filteredAppointments.map((appt) => {
                        const badge = getStatusBadge(appt.status);
                        return (
                          <article
                            key={appt.id}
                            data-appointment-card
                            className={`rounded-[24px] border p-5 sm:p-6 shadow-[0_12px_32px_rgba(14,47,82,0.05)] ${
                              appt.isUpcoming
                                ? "border-sky-200/90 bg-gradient-to-br from-[#f4fafe] to-white"
                                : "border-slate-200/90 bg-white"
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0c5d87]">
                                  {appt.doctorName}
                                </p>
                                <h2 className="mt-1 text-[18px] sm:text-[19px] font-semibold text-[#0a233f]">
                                  {appt.treatment}
                                </h2>
                              </div>

                              <span
                                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] font-semibold ${badge.classes}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                                />
                                {badge.label}
                              </span>
                            </div>

                            <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2 text-[12.5px] font-medium text-slate-600">
                              {badge.explanation}
                            </p>

                            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-[13.5px]">
                              <div>
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                  Preferred Date
                                </dt>
                                <dd className="mt-1 font-semibold text-[#0a233f]">
                                  {formatIsoDateReadable(appt.preferredDate)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                  Preferred Time
                                </dt>
                                <dd className="mt-1 font-semibold text-[#0a233f]">
                                  {appt.preferredTime}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                  Patient Name
                                </dt>
                                <dd className="mt-1 font-medium text-slate-700">
                                  {appt.fullName}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                                  Booking Reference
                                </dt>
                                <dd className="mt-1 font-mono font-semibold text-[#0c5d87]">
                                  {appt.reference}
                                </dd>
                              </div>
                            </dl>

                            {appt.notes && (
                              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/75 px-4 py-3 text-[13px] text-slate-600">
                                <span className="font-semibold text-[#0a233f]">
                                  Notes:{" "}
                                </span>
                                {appt.notes}
                              </div>
                            )}
                          </article>
                        );
                      })
                    )}
                  </section>
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div data-dash-view className="space-y-6">
              <div
                data-dash-card
                className="rounded-[26px] border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[0_18px_50px_rgba(14,47,82,0.06)]"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0c5d87]">
                      Account Details
                    </p>
                    <h1 className="mt-1 text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#0a233f]">
                      My Profile
                    </h1>
                    <p className="mt-1 text-[13.5px] text-slate-500">
                      Manage your patient name and contact number for{" "}
                      {CLINIC_INFO.name}.
                    </p>
                  </div>

                  {!isEditingProfile && (
                    <button
                      type="button"
                      onClick={startEditingProfile}
                      className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] to-[#0891b2] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:brightness-110"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </div>

                {profileSaveState.success && (
                  <div
                    role="status"
                    className="mt-5 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13.5px] font-medium text-emerald-800"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{profileSaveState.success}</span>
                  </div>
                )}

                {profileSaveState.error && (
                  <div
                    role="alert"
                    className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-800"
                  >
                    {profileSaveState.error}
                  </div>
                )}

                <div className="mt-6 flex items-center gap-4 border-b border-slate-100 pb-6">
                  {patient.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={patient.avatarUrl}
                      alt={patient.fullName}
                      className="h-16 w-16 shrink-0 rounded-2xl object-cover border border-sky-200 shadow-xs"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0e3f69] to-[#0891b2] text-[20px] font-semibold text-white shadow-xs">
                      {patient.initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-[19px] font-semibold text-[#0a233f] break-words">
                      {patient.fullName}
                    </h2>
                    <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Verified Email Active</span>
                    </div>
                  </div>
                </div>

                {isEditingProfile ? (
                  <form
                    onSubmit={(e) => void handleSaveProfile(e)}
                    noValidate
                    className="mt-6 space-y-5"
                  >
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="profile-full-name"
                          className="block text-[13px] font-semibold text-[#113154]"
                        >
                          Full Name <span className="text-cyan-600">*</span>
                        </label>
                        <input
                          id="profile-full-name"
                          name="fullName"
                          type="text"
                          autoComplete="name"
                          disabled={profileSaveState.saving}
                          value={profileFullNameInput}
                          onChange={(e) => {
                            setProfileFullNameInput(e.target.value);
                            if (profileFieldErrors.fullName) {
                              setProfileFieldErrors((prev) => ({
                                ...prev,
                                fullName: undefined,
                              }));
                            }
                          }}
                          aria-invalid={Boolean(profileFieldErrors.fullName)}
                          placeholder="Enter your full name"
                          className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/75 px-4 py-3 text-[14.5px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:border-cyan-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-cyan-500/12 disabled:opacity-60"
                        />
                        {profileFieldErrors.fullName && (
                          <p className="mt-1.5 text-[12.5px] text-rose-600">
                            {profileFieldErrors.fullName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="profile-phone"
                          className="block text-[13px] font-semibold text-[#113154]"
                        >
                          Phone Number{" "}
                          <span className="font-normal text-slate-400">
                            (10–13 digits)
                          </span>
                        </label>
                        <input
                          id="profile-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          disabled={profileSaveState.saving}
                          value={profilePhoneInput}
                          onChange={(e) => {
                            setProfilePhoneInput(e.target.value);
                            if (profileFieldErrors.phone) {
                              setProfileFieldErrors((prev) => ({
                                ...prev,
                                phone: undefined,
                              }));
                            }
                          }}
                          aria-invalid={Boolean(profileFieldErrors.phone)}
                          placeholder="e.g. 9876543210"
                          className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/75 px-4 py-3 text-[14.5px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:border-cyan-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-cyan-500/12 disabled:opacity-60"
                        />
                        {profileFieldErrors.phone && (
                          <p className="mt-1.5 text-[12.5px] text-rose-600">
                            {profileFieldErrors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-[13px] text-slate-600">
                      <p className="font-semibold text-[#0a233f]">
                        Verified Email:{" "}
                        <span className="font-medium text-[#0c5d87]">
                          {patient.verifiedEmail}
                        </span>
                      </p>
                      <p className="mt-1 text-[12.5px] text-slate-500">
                        Your verified email is locked to keep your clinic
                        appointments linked safely. Use your Clerk sign-in
                        account settings if you need to manage login emails.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        disabled={profileSaveState.saving}
                        onClick={cancelEditingProfile}
                        className="inline-flex cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0a233f] transition-colors hover:bg-slate-50 disabled:opacity-60"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={profileSaveState.saving}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] to-[#0891b2] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                      >
                        {profileSaveState.saving ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                            />
                            <span>Saving Changes...</span>
                          </>
                        ) : (
                          <span>Save Changes</span>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                        Full Name
                      </dt>
                      <dd className="mt-1.5 text-[15.5px] font-semibold text-[#0a233f]">
                        {patient.fullName}
                      </dd>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                        Verified Email Address
                      </dt>
                      <dd className="mt-1.5 break-all text-[15.5px] font-semibold text-[#0c5d87]">
                        {patient.verifiedEmail}
                      </dd>
                      <p className="mt-1 text-[11.5px] text-slate-400">
                        Managed by Clerk authentication
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                        Phone Number
                      </dt>
                      <dd className="mt-1.5 text-[15.5px] font-semibold text-[#0a233f]">
                        {patient.phone || "Not provided yet"}
                      </dd>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/75 p-5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                        Account Created
                      </dt>
                      <dd className="mt-1.5 text-[15.5px] font-semibold text-[#0a233f]">
                        {patient.memberSince || "Verified Account"}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>
            </div>
          )}

          {activeTab === "support" && (
            <div data-dash-view className="space-y-6">
              <div
                data-dash-card
                className="rounded-[26px] border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[0_18px_50px_rgba(14,47,82,0.06)]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0c5d87]">
                  Clinic Assistance
                </p>
                <h1 className="mt-1 text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#0a233f]">
                  Help &amp; Support
                </h1>
                <p className="mt-1.5 max-w-[600px] text-[14px] leading-[1.6] text-slate-500">
                  Need to confirm, reschedule, or update an appointment? Reach out
                  directly to our front desk team at {CLINIC_INFO.name}.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-sky-200/80 bg-sky-50/50 p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0c5d87] shadow-xs">
                        <Phone className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0c5d87]">
                          Call Reception
                        </p>
                        <p className="text-[16px] font-semibold text-[#0a233f]">
                          {CLINIC_INFO.phoneDisplay}
                        </p>
                      </div>
                    </div>
                    <a
                      href={CLINIC_INFO.phoneHref}
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0e3f69] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#145083]"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Call Clinic Now</span>
                    </a>
                  </div>

                  <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-xs">
                        <MessageCircle className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-800">
                          WhatsApp Desk
                        </p>
                        <p className="text-[16px] font-semibold text-[#0a233f]">
                          Direct Appointment Help
                        </p>
                      </div>
                    </div>
                    <a
                      href={CLINIC_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-800"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Message on WhatsApp</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5">
                    <div className="flex items-start gap-3">
                      <MapPin
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#0c5d87]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                          Clinic Address
                        </p>
                        <p className="mt-1.5 text-[14px] leading-[1.6] text-[#0a233f]">
                          {CLINIC_INFO.addressLines.join(" ")}
                        </p>
                        <a
                          href={CLINIC_INFO.mapsDirectionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0c5d87] hover:underline"
                        >
                          <span>Get Directions</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-5">
                    <div className="flex items-start gap-3">
                      <Clock
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#0c5d87]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                          Opening Hours
                        </p>
                        <p className="mt-1.5 text-[14px] font-semibold text-[#0a233f]">
                          {CLINIC_INFO.hours.days}
                        </p>
                        <p className="mt-1 text-[13.5px] text-slate-600">
                          Morning: {CLINIC_INFO.hours.morning}
                        </p>
                        <p className="text-[13.5px] text-slate-600">
                          Evening: {CLINIC_INFO.hours.evening}
                        </p>
                        <p className="mt-1 text-[13px] font-medium text-rose-600">
                          {CLINIC_INFO.hours.closed}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Sign Out Confirmation Modal */}
      {signOutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-modal-title"
          aria-describedby="signout-modal-desc"
        >
          <div
            aria-hidden="true"
            onClick={() => setSignOutModalOpen(false)}
            className="fixed inset-0 bg-[#07182c]/60 backdrop-blur-xs"
          />

          <div className="relative z-10 w-full max-w-[400px] rounded-[24px] border border-slate-200/90 bg-white p-6 sm:p-7 shadow-[0_24px_70px_rgba(6,22,40,0.32)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setSignOutModalOpen(false)}
                aria-label="Close sign out dialog"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <h2
              id="signout-modal-title"
              className="mt-4 text-[20px] font-semibold tracking-[-0.015em] text-[#0a233f]"
            >
              Want to sign out?
            </h2>
            <p
              id="signout-modal-desc"
              className="mt-1.5 text-[14px] leading-[1.6] text-slate-500"
            >
              You will be signed out of your {CLINIC_INFO.name} patient portal
              and returned to the homepage.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSignOutModalOpen(false)}
                className="inline-flex cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0a233f] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                Cancel
              </button>

              {clerkConfigured ? (
                <SignOutButton redirectUrl="/">
                  <button
                    type="button"
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] to-[#0891b2] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_20px_rgba(8,145,178,0.24)] transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Yes, Sign Out</span>
                  </button>
                </SignOutButton>
              ) : (
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] to-[#0891b2] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_20px_rgba(8,145,178,0.24)] transition-all hover:brightness-110"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Yes, Sign Out</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
