"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BOOKING_STEPS,
  CLINIC_TIME_SESSIONS,
  DOCTOR_PROFILE,
  TREATMENT_OPTIONS,
  buildAppointmentWhatsAppUrl,
  formatIsoDateReadable,
} from "@/data/appointment";
import { registerSafeReveal } from "@/lib/useSectionReveal";
import { supabase } from "@/lib/supabase";
import { AppointmentCalendar } from "./AppointmentCalendar";
import { DentalGridLayer } from "./DentalGridLayer";

gsap.registerPlugin(ScrollTrigger);

const emptySubscribe = () => () => {};

function useHasMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface PatientDetails {
  fullName: string;
  phone: string;
  email: string;
}

interface StepErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  treatment?: string;
  date?: string;
  time?: string;
}

interface SubmittedBookingSummary {
  id: string;
  status: string;
  fullName: string;
  phone: string;
  email: string;
  treatment: string;
  date: string;
  time: string;
  notes: string;
}

interface SubmitAlert {
  kind: "duplicate" | "duplicate-email" | "error";
  title?: string;
  message: string;
  loginEmail?: string;
}

type EmailCheckState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "clear"; verifiedEmail: string }
  | { status: "active-exists"; email: string }
  | { status: "error"; message: string };

type AvailabilityStatus = "idle" | "loading" | "ready" | "error";

const BOOKED_SLOT_MESSAGE =
  "This slot is already booked. Please select another time.";

export function BookAppointmentContent({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const stepPanelRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<number>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<number>(1);
  const [patient, setPatient] = useState<PatientDetails>({
    fullName: "",
    phone: "",
    email: "",
  });
  const [selectedTreatment, setSelectedTreatment] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [website, setWebsite] = useState<string>("");
  const [errors, setErrors] = useState<StepErrors>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [emailCheckState, setEmailCheckState] = useState<EmailCheckState>({
    status: "idle",
  });
  const [submitAlert, setSubmitAlert] = useState<SubmitAlert | null>(null);
  const [availabilityStatus, setAvailabilityStatus] =
    useState<AvailabilityStatus>("idle");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [availabilityError, setAvailabilityError] = useState<string | null>(
    null
  );
  const [availabilityRefreshKey, setAvailabilityRefreshKey] = useState(0);
  const [submittedBooking, setSubmittedBooking] =
    useState<SubmittedBookingSummary | null>(null);
  const isSubmitted = submittedBooking !== null;
  const mounted = useHasMounted();

  const nowInfo = useMemo(() => {
    if (!mounted) return null;
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return {
      iso: `${yyyy}-${mm}-${dd}`,
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  }, [mounted]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const cleanups: Array<{ disconnect: () => void }> = [];
      const ctx = gsap.context(() => {
        const playEntrance = () => {
          const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

          tl.fromTo(
            "[data-book-back]",
            { y: -10, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.42, clearProps: "transform,opacity" },
            0
          )
            .fromTo(
              "[data-book-eyebrow]",
              { y: 12, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.44, clearProps: "transform,opacity" },
              0.04
            )
            .fromTo(
              "[data-book-headline]",
              { y: 22, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.55,
                stagger: 0.07,
                clearProps: "transform,opacity",
              },
              0.08
            )
            .fromTo(
              "[data-book-sub]",
              { y: 14, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.45, clearProps: "transform,opacity" },
              0.16
            )
            .fromTo(
              "[data-book-doctor-card]",
              { y: 18, scale: 0.96, opacity: 0 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 0.55,
                clearProps: "transform,opacity",
              },
              0.14
            )
            .fromTo(
              "[data-booking-card]",
              { y: 20, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.52,
                stagger: 0.08,
                clearProps: "transform,opacity",
              },
              0.18
            )
            .fromTo(
              "[data-step-pill]",
              { y: 8, scale: 0.94, opacity: 0 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 0.35,
                stagger: 0.04,
                clearProps: "transform,opacity",
              },
              0.24
            );
        };

        if (embedded) {
          cleanups.push(
            registerSafeReveal(root, "[data-book-eyebrow]", { y: 12 }, 0.04),
            registerSafeReveal(root, "[data-book-headline]", { y: 20 }, 0.07),
            registerSafeReveal(root, "[data-book-sub]", { y: 14 }, 0.05),
            registerSafeReveal(
              root,
              "[data-book-doctor-card]",
              { y: 18, scale: 0.96 },
              0.06
            ),
            registerSafeReveal(root, "[data-booking-card]", { y: 20 }, 0.08),
            registerSafeReveal(
              root,
              "[data-step-pill]",
              { y: 8, scale: 0.94 },
              0.04
            ),
            registerSafeReveal(root, "[data-form-field]", { y: 12 }, 0.06)
          );
        } else {
          playEntrance();
          cleanups.push(
            registerSafeReveal(root, "[data-form-field]", { y: 12 }, 0.06)
          );
        }

        gsap.to("[data-book-float]", {
          y: -9,
          rotation: 1.2,
          duration: 3.8,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        gsap.to("[data-book-glow]", {
          scale: 1.14,
          opacity: 0.92,
          duration: 3.4,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        const onPreloaderExit = () => {
          if (!embedded && window.scrollY < 140) {
            playEntrance();
          }
        };
        window.addEventListener("suhaas:preloader-exit", onPreloaderExit);

        return () => {
          window.removeEventListener("suhaas:preloader-exit", onPreloaderExit);
        };
      }, root);

      return () => {
        cleanups.forEach((c) => c.disconnect());
        ctx.revert();
      };
    });

    return () => mm.revert();
  }, [embedded]);

  useEffect(() => {
    const panel = stepPanelRef.current;
    const rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
    if (!panel) return () => cancelAnimationFrame(rafId);

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          panel,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.42,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );

        const staggerItems = panel.querySelectorAll("[data-step-stagger]");
        if (staggerItems.length > 0) {
          gsap.fromTo(
            staggerItems,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.4,
              stagger: 0.045,
              delay: 0.06,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          );
        }
      }, panel);

      return () => ctx.revert();
    });

    return () => {
      cancelAnimationFrame(rafId);
      mm.revert();
    };
  }, [step, isSubmitted]);

  const isSelectedDateToday = Boolean(nowInfo && selectedDate === nowInfo.iso);

  const bookedSlotsSet = useMemo(() => new Set(bookedSlots), [bookedSlots]);

  useEffect(() => {
    if (!selectedDate || submittedBooking !== null || (step !== 4 && step !== 5)) {
      return;
    }

    const controller = new AbortController();

    const loadAvailability = async () => {
      setAvailabilityStatus("loading");
      setAvailabilityError(null);
      setBookedSlots([]);

      try {
        const res = await fetch(
          `/api/appointments/availability?date=${encodeURIComponent(selectedDate)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = (await res.json().catch(() => null)) as {
          success?: boolean;
          bookedSlots?: string[];
          error?: string;
        } | null;

        if (!res.ok || !data?.success || !Array.isArray(data.bookedSlots)) {
          setAvailabilityStatus("error");
          setBookedSlots([]);
          setSelectedTime("");
          setAvailabilityError(
            data?.error ||
              "Unable to verify slot availability right now. Please retry before picking a time."
          );
          return;
        }

        const confirmed = data.bookedSlots;
        setBookedSlots(confirmed);
        setAvailabilityStatus("ready");
        setAvailabilityError(null);
        setSelectedTime((prev) =>
          prev && confirmed.includes(prev) ? "" : prev
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        setAvailabilityStatus("error");
        setBookedSlots([]);
        setSelectedTime("");
        setAvailabilityError(
          "Network error while loading slot availability. Please retry."
        );
      }
    };

    void loadAvailability();

    return () => {
      controller.abort();
    };
  }, [selectedDate, step, availabilityRefreshKey, submittedBooking]);

  const selectedSessionTitle = useMemo(() => {
    for (const s of CLINIC_TIME_SESSIONS) {
      if (s.slots.some((slot) => slot.label === selectedTime)) {
        return `${s.title} (${s.hoursLabel})`;
      }
    }
    return "";
  }, [selectedTime]);

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: StepErrors = {};

    if (targetStep === 1) {
      const trimmedEmail = patient.email.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!trimmedEmail || trimmedEmail.length > 160 || !emailRegex.test(trimmedEmail)) {
        nextErrors.email = "Please enter a valid email address to continue.";
      }
    } else if (targetStep === 2) {
      if (patient.fullName.trim().length < 2) {
        nextErrors.fullName = "Please enter your full name (at least 2 characters).";
      }
      const digits = patient.phone.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 13) {
        nextErrors.phone = "Please enter a valid 10-digit phone number.";
      }
    } else if (targetStep === 3) {
      if (!selectedTreatment) {
        nextErrors.treatment = "Please choose a treatment to continue.";
      }
    } else if (targetStep === 4) {
      if (!selectedDate) {
        nextErrors.date = "Please choose an available date (Monday – Saturday).";
      } else {
        const [y, m, d] = selectedDate.split("-").map(Number);
        if (new Date(y, m - 1, d).getDay() === 0) {
          nextErrors.date = "Suhaas Dental Care is closed on Sundays.";
        }
      }
    } else if (targetStep === 5) {
      if (availabilityStatus !== "ready") {
        nextErrors.time =
          "Please wait until slot availability loads before continuing.";
      } else if (!selectedTime || bookedSlotsSet.has(selectedTime)) {
        nextErrors.time = "Please choose an available appointment time.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleVerifyEmailContinue = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (emailCheckState.status === "checking") return;
    if (!validateStep(1)) return;

    const normalizedEmail = patient.email.trim().toLowerCase();
    setEmailCheckState({ status: "checking" });
    setErrors((er) => ({ ...er, email: undefined }));

    try {
      const response = await fetch("/api/appointments/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = (await response.json().catch(() => null)) as {
        success?: boolean;
        hasActiveAppointment?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !data?.success || typeof data.hasActiveAppointment !== "boolean") {
        setMaxReachedStep(1);
        setEmailCheckState({
          status: "error",
          message:
            data?.error ||
            "Unable to verify your email right now. Please try again.",
        });
        return;
      }

      if (data.hasActiveAppointment) {
        setMaxReachedStep(1);
        setEmailCheckState({
          status: "active-exists",
          email: normalizedEmail,
        });
        return;
      }

      setPatient((p) => ({ ...p, email: normalizedEmail }));
      setEmailCheckState({ status: "clear", verifiedEmail: normalizedEmail });
      setStep(2);
      setMaxReachedStep((prev) => Math.max(prev, 2));
    } catch {
      setMaxReachedStep(1);
      setEmailCheckState({
        status: "error",
        message:
          "Network error while verifying your email. Please check your connection and retry.",
      });
    }
  };

  const handleNext = () => {
    if (step === 1) {
      void handleVerifyEmailContinue();
      return;
    }
    if (!validateStep(step)) return;
    const next = Math.min(6, step + 1);
    setStep(next);
    setMaxReachedStep((prev) => Math.max(prev, next));
  };

  const handleBack = () => {
    setErrors({});
    setSubmitAlert(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleJumpStep = (stepNumber: number) => {
    if (isSubmitted || stepNumber > maxReachedStep) return;
    if (
      stepNumber > 1 &&
      (emailCheckState.status !== "clear" ||
        emailCheckState.verifiedEmail !== patient.email.trim().toLowerCase())
    ) {
      return;
    }
    setErrors({});
    setSubmitAlert(null);
    setStep(stepNumber);
  };

  const handleSelectDate = (isoDate: string) => {
    setSelectedDate(isoDate);
    setSelectedTime("");
    setBookedSlots([]);
    setAvailabilityError(null);
    setAvailabilityStatus("loading");
    setErrors((prev) => ({ ...prev, date: undefined, time: undefined }));
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (
      emailCheckState.status !== "clear" ||
      !validateStep(1) ||
      !validateStep(2) ||
      !validateStep(3) ||
      !validateStep(4) ||
      !validateStep(5)
    ) {
      return;
    }

    setIsSubmitting(true);
    setSubmitAlert(null);

    const payloadSnapshot = {
      fullName: patient.fullName.trim(),
      phone: patient.phone.trim(),
      email: patient.email.trim().toLowerCase(),
      treatment: selectedTreatment,
      preferredDate: selectedDate,
      preferredTime: selectedTime,
      notes: notes.trim(),
      website,
    };

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }
      }

      const response = await fetch("/api/appointments", {
        method: "POST",
        headers,
        body: JSON.stringify(payloadSnapshot),
      });

      const data = (await response.json().catch(() => null)) as {
        code?: string;
        message?: string;
        detail?: string;
        error?: string;
        booking?: {
          id: string;
          status: string;
          treatment: string;
          preferredDate: string;
          preferredTime: string;
        };
      } | null;

      if (!response.ok || !data?.booking?.id) {
        if (
          response.status === 409 &&
          data?.code === "DUPLICATE_EMAIL_APPOINTMENT"
        ) {
          setSubmitAlert({
            kind: "duplicate-email",
            title: "You have already booked an appointment!",
            message:
              "Please sign in to access your existing appointment and continue with the next steps.",
            loginEmail: payloadSnapshot.email,
          });
          return;
        }

        if (response.status === 409 && data?.code === "DUPLICATE_APPOINTMENT") {
          setSubmitAlert({
            kind: "duplicate",
            title: "Appointment Already Booked",
            message:
              "You have already submitted an appointment request for this date and time. Please check your existing booking before submitting again.",
          });
          return;
        }

        if (response.status === 409) {
          setAvailabilityRefreshKey((k) => k + 1);
          setSubmitAlert({
            kind: data?.code === "SLOT_ALREADY_BOOKED" ? "duplicate" : "error",
            title: "Time Slot Unavailable",
            message:
              data?.message ||
              data?.error ||
              BOOKED_SLOT_MESSAGE,
          });
          return;
        }

        setSubmitAlert({
          kind: "error",
          message:
            data?.message ||
            data?.error ||
            "Unable to submit your appointment request right now. Please try again or call 094923 44288.",
        });
        return;
      }

      // Reset form inputs only after verified database insertion
      setSubmittedBooking({
        id: data.booking.id,
        status: data.booking.status,
        fullName: payloadSnapshot.fullName,
        phone: payloadSnapshot.phone,
        email: payloadSnapshot.email,
        treatment: data.booking.treatment,
        date: data.booking.preferredDate,
        time: data.booking.preferredTime,
        notes: payloadSnapshot.notes,
      });

      setStep(1);
      setMaxReachedStep(1);
      setEmailCheckState({ status: "idle" });
      setPatient({ fullName: "", phone: "", email: "" });
      setSelectedTreatment("");
      setSelectedDate("");
      setSelectedTime("");
      setNotes("");
      setWebsite("");
      setBookedSlots([]);
      setAvailabilityError(null);
      setAvailabilityStatus("idle");
      setErrors({});
    } catch {
      setSubmitAlert({
        kind: "error",
        message:
          "Network error while submitting your request. Please check your connection and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartOver = () => {
    setSubmittedBooking(null);
    setSubmitAlert(null);
    setStep(1);
    setMaxReachedStep(1);
    setEmailCheckState({ status: "idle" });
    setPatient({ fullName: "", phone: "", email: "" });
    setSelectedTreatment("");
    setSelectedDate("");
    setSelectedTime("");
    setNotes("");
    setWebsite("");
    setBookedSlots([]);
    setAvailabilityError(null);
    setAvailabilityStatus("idle");
    setErrors({});
  };

  const HeadingTag = embedded ? "h2" : "h1";

  return (
    <section
      id="appointment"
      ref={rootRef}
      aria-label="Book Appointment"
      className={
        embedded
          ? "relative w-full scroll-mt-[70px] overflow-x-clip bg-gradient-to-b from-[#204872] via-[#1b4168] to-[#204872] py-16 sm:py-20 lg:py-24"
          : "relative w-full min-h-[calc(100svh-70px)] overflow-hidden bg-gradient-to-b from-[#1e466f] via-[#1b3f65] to-[#112e4b] py-10 sm:py-14 lg:py-16"
      }
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <DentalGridLayer />
        <div className="absolute right-[6%] top-[10%] h-[360px] w-[420px] rounded-full bg-cyan-300/18 blur-3xl" />
        <div className="absolute -left-24 bottom-[10%] h-[300px] w-[300px] rounded-full bg-sky-300/14 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {!embedded && (
          <div data-book-back className="mb-6 sm:mb-8 flex justify-center lg:justify-start">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 rounded-full border border-white/22 bg-white/10 px-4 py-2 text-[13px] font-medium text-white/90 backdrop-blur-md transition-all duration-200 hover:border-cyan-200/50 hover:bg-white/16 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/80"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              >
                <path d="M12.5 8h-9" />
                <path d="M7.5 3.5 3 8l4.5 4.5" />
              </svg>
              <span>Back to Home</span>
            </Link>
          </div>
        )}

        {/* Section Header + Dental Visual */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7 text-center lg:text-left">
            <div
              data-book-eyebrow
              className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/12 px-3.5 py-1.5 backdrop-blur-md"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
              <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-cyan-100">
                BOOK APPOINTMENT • SUHAAS DENTAL CARE
              </span>
            </div>

            <HeadingTag className="mt-4 text-[32px] sm:text-[44px] lg:text-[50px] font-semibold tracking-[-0.025em] leading-[1.09] text-white drop-shadow-[0_4px_24px_rgba(8,24,44,0.28)]">
              <span data-book-headline className="block">
                Your journey to a
              </span>{" "}
              <span data-book-headline className="block">
                healthier smile starts here.
              </span>
            </HeadingTag>

            <p
              data-book-sub
              className="mx-auto lg:mx-0 mt-4 max-w-[540px] text-[15.5px] sm:text-[17px] font-normal leading-[1.6] text-white/88"
            >
              Schedule your visit with Suhaas Dental Care.
            </p>
          </div>

          <div data-book-doctor-card className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-[420px] rounded-[28px] border border-cyan-200/30 bg-[#0f2c49]/65 p-5 sm:p-6 backdrop-blur-xl shadow-[0_26px_64px_rgba(6,22,40,0.4)]">
              <div
                aria-hidden="true"
                data-book-glow
                className="pointer-events-none absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/24 blur-3xl opacity-65"
              />
              <div className="relative flex items-center gap-5">
                <div
                  data-book-float
                  className="relative w-20 sm:w-24 shrink-0 aspect-[465/710]"
                >
                  <Image
                    src="/images/molar-tooth.webp"
                    alt="3D white ceramic molar visual for Suhaas Dental Care appointment booking"
                    width={465}
                    height={710}
                    sizes="96px"
                    className="tooth-enamel-filter h-full w-full object-contain"
                  />
                </div>
                <div className="text-left">
                  <span className="inline-block rounded-full border border-cyan-200/30 bg-cyan-300/12 px-2.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-cyan-100">
                    Mon – Sat
                  </span>
                  <p className="mt-2 text-[16px] font-semibold text-white">
                    {DOCTOR_PROFILE.name}
                  </p>
                  <p className="text-[12.5px] font-medium text-cyan-100/90">
                    {DOCTOR_PROFILE.credentials}
                  </p>
                  <p className="mt-1 text-[12px] text-white/75">
                    {DOCTOR_PROFILE.center}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Step Booking Workspace + Doctor & Summary Sidebar */}
        <div className="mt-10 sm:mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div data-booking-card className="lg:col-span-8">
            <div className="rounded-[30px] border border-white/24 bg-[#103253]/70 p-5 sm:p-8 lg:p-9 backdrop-blur-xl shadow-[0_28px_68px_rgba(6,22,40,0.36),inset_0_1px_0_rgba(255,255,255,0.18)]">
              {!isSubmitted && (
                <nav aria-label="Booking progress" className="pb-6 border-b border-white/14">
                  <ol className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
                    {BOOKING_STEPS.map((item) => {
                      const isActive = step === item.number;
                      const isCompleted =
                        item.number < step ||
                        (item.number <= maxReachedStep && item.number !== step);
                      const isClickable = item.number <= maxReachedStep;

                      return (
                        <li key={item.number} data-step-pill>
                          <button
                            type="button"
                            disabled={!isClickable}
                            onClick={() => handleJumpStep(item.number)}
                            aria-current={isActive ? "step" : undefined}
                            className={`flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${
                              isActive
                                ? "bg-white text-[#103354] shadow-[0_8px_22px_rgba(165,243,252,0.3)]"
                                : isCompleted
                                ? "cursor-pointer bg-cyan-300/18 text-cyan-100 border border-cyan-200/30 hover:bg-cyan-300/26"
                                : "cursor-not-allowed bg-white/[0.05] text-white/45"
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-semibold ${
                                isActive
                                  ? "bg-[#103354] text-white"
                                  : isCompleted
                                  ? "bg-cyan-200/25 text-white"
                                  : "bg-white/10 text-white/55"
                              }`}
                            >
                              {item.number < step ? "✓" : item.number}
                            </span>
                            <span className="text-[10.5px] sm:text-[12px] font-medium truncate max-w-full">
                              {item.label}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </nav>
              )}

              <div ref={stepPanelRef} className={isSubmitted ? "" : "pt-7"}>
                {submittedBooking ? (
                  <div role="status" aria-live="polite" className="text-center sm:text-left">
                    <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/40 bg-cyan-300/16 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-cyan-100">
                      <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
                      Request Received • Pending Clinic Confirmation
                    </div>

                    <h3 className="mt-4 text-[26px] sm:text-[32px] font-semibold tracking-[-0.02em] text-white">
                      Appointment Request Submitted
                    </h3>

                    <p className="mt-2 text-[14.5px] leading-[1.65] text-white/82">
                      Your appointment request has been saved (Reference:{" "}
                      <span className="font-semibold text-cyan-100">
                        {submittedBooking.id.slice(0, 8).toUpperCase()}
                      </span>
                      ). Our team at {DOCTOR_PROFILE.clinicName} will confirm your exact slot
                      shortly. You can also share this summary directly via WhatsApp or phone.
                    </p>

                    <div data-step-stagger className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-white/18 bg-[#0b253f]/65 p-5 sm:p-6 sm:grid-cols-2 text-left">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                          Patient Name
                        </p>
                        <p className="mt-1 text-[15px] font-semibold text-white">
                          {submittedBooking.fullName}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                          Phone Number
                        </p>
                        <p className="mt-1 text-[15px] font-semibold text-white">
                          {submittedBooking.phone}
                        </p>
                      </div>
                      {submittedBooking.email && (
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                            Email Address
                          </p>
                          <p className="mt-1 text-[14.5px] text-white/90">
                            {submittedBooking.email}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                          Selected Treatment
                        </p>
                        <p className="mt-1 text-[15px] font-semibold text-cyan-100">
                          {submittedBooking.treatment}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                          Preferred Date
                        </p>
                        <p className="mt-1 text-[15px] font-semibold text-white">
                          {formatIsoDateReadable(submittedBooking.date)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                          Preferred Time
                        </p>
                        <p className="mt-1 text-[15px] font-semibold text-white">
                          {submittedBooking.time}
                        </p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                          Doctor
                        </p>
                        <p className="mt-1 text-[14.5px] text-white/92">
                          {DOCTOR_PROFILE.name}, {DOCTOR_PROFILE.credentials} —{" "}
                          {DOCTOR_PROFILE.center}
                        </p>
                      </div>
                      {submittedBooking.notes && (
                        <div className="sm:col-span-2">
                          <p className="text-[11px] uppercase tracking-[0.14em] text-cyan-200/75">
                            Additional Notes
                          </p>
                          <p className="mt-1 text-[14px] text-white/85">
                            {submittedBooking.notes}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-7 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                      <a
                        href={buildAppointmentWhatsAppUrl({
                          fullName: submittedBooking.fullName,
                          phone: submittedBooking.phone,
                          email: submittedBooking.email,
                          treatment: submittedBooking.treatment,
                          date: submittedBooking.date,
                          time: submittedBooking.time,
                          notes: submittedBooking.notes,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-[14px] font-semibold text-[#103354] shadow-[0_12px_30px_rgba(6,22,40,0.3)] transition-all duration-300 hover:bg-cyan-50 hover:-translate-y-0.5"
                      >
                        <span>Send Request on WhatsApp</span>
                      </a>

                      <a
                        href={DOCTOR_PROFILE.phoneHref}
                        className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/12 px-6 py-3.5 text-[13.5px] font-medium text-white transition-colors hover:bg-white/20"
                      >
                        Call {DOCTOR_PROFILE.phoneDisplay}
                      </a>

                      <button
                        type="button"
                        onClick={handleStartOver}
                        className="cursor-pointer inline-flex items-center justify-center rounded-full border border-white/18 px-5 py-3.5 text-[13px] font-medium text-cyan-100 transition-colors hover:bg-white/10"
                      >
                        Book Another Appointment
                      </button>
                    </div>
                  </div>
                ) : step === 1 ? (
                  <form onSubmit={(e) => void handleVerifyEmailContinue(e)} noValidate>
                    <h3 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-white">
                      Step 1 — Verify Your Email
                    </h3>
                    <p className="mt-1.5 text-[14px] text-white/78">
                      Enter your email address first so we can check for any existing active
                      appointment with Suhaas Dental Care.
                    </p>

                    <div className="mt-6">
                      <div data-form-field data-step-stagger>
                        <label htmlFor="book-email" className="block text-[13px] font-medium text-white/90">
                          Email Address <span className="text-cyan-200">*</span>
                        </label>
                        <input
                          id="book-email"
                          type="email"
                          autoComplete="email"
                          disabled={emailCheckState.status === "checking"}
                          value={patient.email}
                          onChange={(e) => {
                            setPatient((p) => ({ ...p, email: e.target.value }));
                            if (errors.email) setErrors((er) => ({ ...er, email: undefined }));
                            if (emailCheckState.status !== "idle") {
                              setEmailCheckState({ status: "idle" });
                              setMaxReachedStep(1);
                            }
                          }}
                          aria-invalid={Boolean(errors.email)}
                          placeholder="you@example.com"
                          className="mt-1.5 w-full rounded-xl border border-white/22 bg-[#0b253f]/60 px-4 py-3 text-[14.5px] text-white placeholder:text-white/45 focus:border-cyan-200/75 focus:outline-none focus:ring-2 focus:ring-cyan-200/35 disabled:opacity-60"
                        />
                        {errors.email && (
                          <p className="mt-1.5 text-[12.5px] text-cyan-200">{errors.email}</p>
                        )}
                      </div>
                    </div>

                    {emailCheckState.status === "active-exists" && (
                      <div
                        role="alert"
                        className="mt-6 rounded-2xl border border-cyan-200/45 bg-[#0e3254]/90 p-5 text-[13.5px] leading-[1.6] text-cyan-50 shadow-[0_14px_34px_rgba(8,29,51,0.32)]"
                      >
                        <p className="text-[16px] font-semibold text-white">
                          You have already booked an appointment!
                        </p>
                        <p className="mt-1.5 text-cyan-100/90">
                          Please sign in to access your existing appointment and continue with the
                          next steps.
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <Link
                            href={`/login?email=${encodeURIComponent(emailCheckState.email)}`}
                            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#38bdf8] via-[#0ea5e9] to-[#06b6d4] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_24px_rgba(6,182,212,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                          >
                            <span>Sign In</span>
                            <span aria-hidden="true">→</span>
                          </Link>
                        </div>
                      </div>
                    )}

                    {emailCheckState.status === "error" && (
                      <div
                        role="alert"
                        className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/45 bg-rose-950/55 px-4 py-3.5 text-[13.5px] text-rose-100"
                      >
                        <span>{emailCheckState.message}</span>
                        <button
                          type="button"
                          onClick={() => void handleVerifyEmailContinue()}
                          className="cursor-pointer rounded-full border border-white/25 bg-white/12 px-4 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/20"
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    <div className="mt-8 flex justify-end">
                      <button
                        type="submit"
                        disabled={emailCheckState.status === "checking"}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold text-[#103354] shadow-[0_12px_30px_rgba(6,22,40,0.3)] transition-all duration-200 hover:bg-cyan-50 hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-75"
                      >
                        {emailCheckState.status === "checking" ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="h-4 w-4 animate-spin rounded-full border-2 border-[#103354]/30 border-t-[#103354]"
                            />
                            <span>Checking Email...</span>
                          </>
                        ) : (
                          <>
                            <span>Continue</span>
                            <span aria-hidden="true">→</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                ) : step === 2 ? (
                  <div>
                    <h3 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-white">
                      Step 2 — Patient Details
                    </h3>
                    <p className="mt-1.5 text-[14px] text-white/78">
                      Tell us who the visit is for so we can prepare your consultation summary.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-200/25 bg-[#0b253f]/50 px-4 py-2.5 text-[13px]">
                      <div className="flex items-center gap-2 text-cyan-100 min-w-0">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_6px_#67e8f9]" />
                        <span className="text-white/65">Verified email:</span>
                        <span className="font-medium text-white truncate">{patient.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleBack}
                        className="cursor-pointer text-[12px] font-semibold text-cyan-200 hover:text-white transition-colors"
                      >
                        Change
                      </button>
                    </div>

                    <div className="mt-5 space-y-4">
                      <div data-form-field data-step-stagger>
                        <label htmlFor="book-full-name" className="block text-[13px] font-medium text-white/90">
                          Full Name <span className="text-cyan-200">*</span>
                        </label>
                        <input
                          id="book-full-name"
                          type="text"
                          autoComplete="name"
                          value={patient.fullName}
                          onChange={(e) => {
                            setPatient((p) => ({ ...p, fullName: e.target.value }));
                            if (errors.fullName) setErrors((er) => ({ ...er, fullName: undefined }));
                          }}
                          aria-invalid={Boolean(errors.fullName)}
                          placeholder="Enter your full name"
                          className="mt-1.5 w-full rounded-xl border border-white/22 bg-[#0b253f]/60 px-4 py-3 text-[14.5px] text-white placeholder:text-white/45 focus:border-cyan-200/75 focus:outline-none focus:ring-2 focus:ring-cyan-200/35"
                        />
                        {errors.fullName && (
                          <p className="mt-1.5 text-[12.5px] text-cyan-200">{errors.fullName}</p>
                        )}
                      </div>

                      <div data-form-field data-step-stagger>
                        <label htmlFor="book-phone" className="block text-[13px] font-medium text-white/90">
                          Phone Number <span className="text-cyan-200">*</span>
                        </label>
                        <input
                          id="book-phone"
                          type="tel"
                          autoComplete="tel"
                          value={patient.phone}
                          onChange={(e) => {
                            setPatient((p) => ({ ...p, phone: e.target.value }));
                            if (errors.phone) setErrors((er) => ({ ...er, phone: undefined }));
                          }}
                          aria-invalid={Boolean(errors.phone)}
                          placeholder="e.g. 094923 44288"
                          className="mt-1.5 w-full rounded-xl border border-white/22 bg-[#0b253f]/60 px-4 py-3 text-[14.5px] text-white placeholder:text-white/45 focus:border-cyan-200/75 focus:outline-none focus:ring-2 focus:ring-cyan-200/35"
                        />
                        {errors.phone && (
                          <p className="mt-1.5 text-[12.5px] text-cyan-200">{errors.phone}</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-8 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleBack}
                        className="cursor-pointer rounded-full border border-white/24 bg-white/10 px-6 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-white/18"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold text-[#103354] shadow-[0_12px_30px_rgba(6,22,40,0.3)] transition-all duration-200 hover:bg-cyan-50 hover:-translate-y-0.5"
                      >
                        <span>Continue to Treatment</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                ) : step === 3 ? (
                  <div>
                    <h3 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-white">
                      Step 3 — Select Treatment
                    </h3>
                    <p className="mt-1.5 text-[14px] text-white/78">
                      Choose the primary dental service you would like to discuss.
                    </p>

                    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {TREATMENT_OPTIONS.map((option) => {
                        const isSelected = selectedTreatment === option.label;
                        return (
                          <button
                            key={option.id}
                            data-step-stagger
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setSelectedTreatment(option.label);
                              setErrors((er) => ({ ...er, treatment: undefined }));
                            }}
                            className={`cursor-pointer group flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${
                              isSelected
                                ? "border-cyan-200/80 bg-white text-[#103354] shadow-[0_12px_28px_rgba(165,243,252,0.28)]"
                                : "border-white/18 bg-[#0b253f]/55 text-white hover:border-cyan-200/45 hover:bg-white/14"
                            }`}
                          >
                            <div>
                              <p className="text-[15px] font-semibold leading-snug">{option.label}</p>
                              <p
                                className={`mt-1 text-[12.5px] leading-snug ${
                                  isSelected ? "text-[#365573]" : "text-white/72"
                                }`}
                              >
                                {option.subtitle}
                              </p>
                            </div>
                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                                isSelected
                                  ? "border-[#103354] bg-[#103354] text-white"
                                  : "border-white/25 text-transparent"
                              }`}
                            >
                              ✓
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {errors.treatment && (
                      <p className="mt-3 text-[12.5px] text-cyan-200">{errors.treatment}</p>
                    )}

                    <div className="mt-8 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleBack}
                        className="cursor-pointer rounded-full border border-white/24 bg-white/10 px-6 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-white/18"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold text-[#103354] shadow-[0_12px_30px_rgba(6,22,40,0.3)] transition-all duration-200 hover:bg-cyan-50 hover:-translate-y-0.5"
                      >
                        <span>Continue to Date</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                ) : step === 4 ? (
                  <div>
                    <h3 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-white">
                      Step 4 — Select Appointment Date
                    </h3>
                    <p className="mt-1.5 text-[14px] text-white/78">
                      Choose an upcoming day from Monday to Saturday (clinic is closed on Sundays).
                    </p>

                    <div data-step-stagger className="mt-6">
                      <AppointmentCalendar
                        selectedDate={selectedDate}
                        onSelectDate={handleSelectDate}
                      />
                    </div>

                    {selectedDate && (
                      <p className="mt-4 text-[13.5px] font-medium text-cyan-100">
                        Selected date: {formatIsoDateReadable(selectedDate)}
                      </p>
                    )}

                    {errors.date && (
                      <p className="mt-3 text-[12.5px] text-cyan-200">{errors.date}</p>
                    )}

                    <div className="mt-8 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleBack}
                        className="cursor-pointer rounded-full border border-white/24 bg-white/10 px-6 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-white/18"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold text-[#103354] shadow-[0_12px_30px_rgba(6,22,40,0.3)] transition-all duration-200 hover:bg-cyan-50 hover:-translate-y-0.5"
                      >
                        <span>Continue to Time</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                ) : step === 5 ? (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-white">
                        Step 5 — Select Preferred Time
                      </h3>

                      {availabilityStatus === "loading" ? (
                        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/14 px-3 py-1 text-[11.5px] font-medium text-cyan-100">
                          <span
                            aria-hidden="true"
                            className="h-3 w-3 animate-spin rounded-full border-2 border-cyan-100/30 border-t-cyan-100"
                          />
                          Checking availability...
                        </span>
                      ) : availabilityStatus === "ready" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200/30 bg-cyan-300/12 px-3 py-1 text-[11.5px] font-medium text-cyan-100">
                          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#67e8f9]" />
                          {bookedSlots.length > 0
                            ? `${bookedSlots.length} ${bookedSlots.length === 1 ? "slot" : "slots"} already booked`
                            : "All clinic slots available"}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1.5 text-[14px] text-white/78">
                      Select an available time for{" "}
                      <span className="font-medium text-white">
                        {formatIsoDateReadable(selectedDate)}
                      </span>
                      . Booked slots reflect active pending and confirmed appointments.
                    </p>

                    {availabilityStatus === "error" && availabilityError && (
                      <div
                        role="alert"
                        className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/45 bg-rose-950/55 px-4 py-3.5 text-[13.5px] text-rose-100"
                      >
                        <span>{availabilityError}</span>
                        <button
                          type="button"
                          onClick={() => setAvailabilityRefreshKey((k) => k + 1)}
                          className="cursor-pointer rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-white/25"
                        >
                          Retry Check
                        </button>
                      </div>
                    )}

                    <div className="mt-6 space-y-6">
                      {CLINIC_TIME_SESSIONS.map((session) => (
                        <div
                          key={session.id}
                          data-step-stagger
                          className="rounded-2xl border border-white/18 bg-[#0b253f]/55 p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/12">
                            <h4 className="text-[15px] font-semibold text-white">{session.title}</h4>
                            <span className="rounded-full border border-cyan-200/30 bg-cyan-300/14 px-3 py-0.5 text-[11.5px] font-medium text-cyan-100">
                              {session.hoursLabel}
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            {session.slots.map((slot) => {
                              const isPastSlotToday = Boolean(
                                isSelectedDateToday &&
                                  nowInfo &&
                                  slot.minutesFromMidnight <= nowInfo.minutes
                              );
                              const isBooked =
                                availabilityStatus === "ready" &&
                                bookedSlotsSet.has(slot.label);
                              const isAvailabilityLocked =
                                availabilityStatus !== "ready";
                              const isDisabled =
                                isPastSlotToday || isBooked || isAvailabilityLocked;
                              const isSelected =
                                selectedTime === slot.label && !isDisabled;

                              return (
                                <div
                                  key={slot.label}
                                  className="relative group/slot"
                                  title={isBooked ? BOOKED_SLOT_MESSAGE : undefined}
                                >
                                  <button
                                    type="button"
                                    disabled={isDisabled}
                                    aria-pressed={isSelected}
                                    aria-label={
                                      isBooked
                                        ? `${slot.label} — ${BOOKED_SLOT_MESSAGE}`
                                        : isPastSlotToday
                                        ? `${slot.label} — Past time unavailable`
                                        : isAvailabilityLocked
                                        ? `${slot.label} — Availability unavailable`
                                        : slot.label
                                    }
                                    onClick={() => {
                                      if (isDisabled) return;
                                      setSelectedTime(slot.label);
                                      setErrors((er) => ({ ...er, time: undefined }));
                                    }}
                                    className={`flex w-full flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${
                                      isSelected
                                        ? "border-white bg-white text-[#103354] font-semibold shadow-[0_8px_20px_rgba(165,243,252,0.32)]"
                                        : isBooked
                                        ? "cursor-not-allowed border-rose-300/30 bg-rose-950/35 text-white/40"
                                        : isPastSlotToday
                                        ? "cursor-not-allowed border-white/10 bg-white/[0.03] text-white/30 line-through"
                                        : isAvailabilityLocked
                                        ? "cursor-wait border-white/12 bg-white/[0.05] text-white/40"
                                        : "cursor-pointer border-white/20 bg-white/10 text-white/90 hover:border-cyan-200/45 hover:bg-white/18"
                                    }`}
                                  >
                                    <span className={isBooked ? "line-through" : ""}>
                                      {slot.label}
                                    </span>
                                    {isBooked && (
                                      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-rose-200/85">
                                        Booked
                                      </span>
                                    )}
                                  </button>

                                  {isBooked && (
                                    <div
                                      role="tooltip"
                                      className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-52 -translate-x-1/2 rounded-xl border border-cyan-200/35 bg-[#091f36]/95 px-3 py-2 text-center text-[11.5px] leading-snug text-cyan-50 opacity-0 shadow-[0_12px_28px_rgba(4,16,30,0.55)] backdrop-blur-md transition-opacity duration-150 group-hover/slot:opacity-100"
                                    >
                                      {BOOKED_SLOT_MESSAGE}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {availabilityStatus === "ready" && bookedSlots.length > 0 && (
                      <p className="mt-4 rounded-xl border border-rose-200/20 bg-[#0b253f]/60 px-3.5 py-2.5 text-[12.5px] text-rose-100/90">
                        Booked slots ({bookedSlots.join(", ")}): {BOOKED_SLOT_MESSAGE}
                      </p>
                    )}

                    {errors.time && (
                      <p className="mt-3 text-[12.5px] text-cyan-200">{errors.time}</p>
                    )}

                    <div className="mt-8 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleBack}
                        className="cursor-pointer rounded-full border border-white/24 bg-white/10 px-6 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-white/18"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        disabled={availabilityStatus !== "ready"}
                        onClick={handleNext}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-[14px] font-semibold text-[#103354] shadow-[0_12px_30px_rgba(6,22,40,0.3)] transition-all duration-200 hover:bg-cyan-50 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <span>Review Summary</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleConfirm}>
                    {/* Hidden anti-spam honeypot */}
                    <div aria-hidden="true" className="sr-only">
                      <label htmlFor="book-website">Website</label>
                      <input
                        id="book-website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                      />
                    </div>

                    <h3 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-white">
                      Step 6 — Additional Info &amp; Review
                    </h3>
                    <p className="mt-1.5 text-[14px] text-white/78">
                      Add any optional notes for your visit and verify your selected appointment
                      summary below.
                    </p>

                    <div data-step-stagger className="mt-5">
                      <label htmlFor="book-notes" className="block text-[13px] font-medium text-white/90">
                        Message or Reason for Visit{" "}
                        <span className="text-white/55 font-normal">(optional)</span>
                      </label>
                      <textarea
                        id="book-notes"
                        rows={3}
                        maxLength={1000}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Share any symptoms, questions, or comfort preferences..."
                        className="mt-1.5 w-full resize-none rounded-xl border border-white/22 bg-[#0b253f]/60 px-4 py-3 text-[14px] text-white placeholder:text-white/45 focus:border-cyan-200/75 focus:outline-none focus:ring-2 focus:ring-cyan-200/35"
                      />
                    </div>

                    <div className="mt-6 rounded-2xl border border-cyan-200/30 bg-[#0b253f]/70 p-5 sm:p-6">
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-cyan-200/90">
                        Appointment Summary
                      </p>
                      <dl className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 text-[14px]">
                        <div>
                          <dt className="text-[11.5px] text-white/60">Patient</dt>
                          <dd className="font-semibold text-white">{patient.fullName}</dd>
                        </div>
                        <div>
                          <dt className="text-[11.5px] text-white/60">Phone</dt>
                          <dd className="font-semibold text-white">{patient.phone}</dd>
                        </div>
                        {patient.email && (
                          <div>
                            <dt className="text-[11.5px] text-white/60">Email</dt>
                            <dd className="text-white/90">{patient.email}</dd>
                          </div>
                        )}
                        <div>
                          <dt className="text-[11.5px] text-white/60">Treatment</dt>
                          <dd className="font-semibold text-cyan-100">{selectedTreatment}</dd>
                        </div>
                        <div>
                          <dt className="text-[11.5px] text-white/60">Date</dt>
                          <dd className="font-semibold text-white">
                            {formatIsoDateReadable(selectedDate)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11.5px] text-white/60">Preferred Time</dt>
                          <dd className="font-semibold text-white">
                            {selectedTime}
                            {selectedSessionTitle ? ` • ${selectedSessionTitle}` : ""}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {submitAlert && (
                      <div
                        role="alert"
                        className={`mt-5 rounded-2xl border px-4 py-4 text-[13.5px] leading-[1.55] ${
                          submitAlert.kind === "duplicate" ||
                          submitAlert.kind === "duplicate-email"
                            ? "border-cyan-200/45 bg-[#0e3254]/88 text-cyan-50 shadow-[0_12px_30px_rgba(8,29,51,0.28)]"
                            : "border-rose-300/45 bg-rose-950/55 text-rose-100"
                        }`}
                      >
                        {submitAlert.title && (
                          <p className="text-[15px] font-semibold text-white">
                            {submitAlert.title}
                          </p>
                        )}
                        <p className={submitAlert.title ? "mt-1.5 text-cyan-100/90" : ""}>
                          {submitAlert.message}
                        </p>
                        {submitAlert.kind === "duplicate-email" && (
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            <Link
                              href={
                                submitAlert.loginEmail
                                  ? `/login?email=${encodeURIComponent(submitAlert.loginEmail)}`
                                  : "/login"
                              }
                              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#38bdf8] via-[#0ea5e9] to-[#06b6d4] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_24px_rgba(6,182,212,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                            >
                              <span>Sign In</span>
                              <span aria-hidden="true">→</span>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleBack}
                        className="cursor-pointer rounded-full border border-white/24 bg-white/10 px-6 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-white/18 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        ← Back
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-[14.5px] font-semibold text-[#103354] shadow-[0_14px_34px_rgba(6,22,40,0.34)] transition-all duration-200 hover:bg-cyan-50 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(165,243,252,0.36)] disabled:cursor-wait disabled:opacity-75"
                      >
                        {isSubmitting ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="h-4 w-4 animate-spin rounded-full border-2 border-[#103354]/30 border-t-[#103354]"
                            />
                            <span>Submitting Request...</span>
                          </>
                        ) : (
                          <span>Confirm Appointment</span>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          <aside data-booking-card className="lg:col-span-4 space-y-6">
            <div className="rounded-[28px] border border-white/22 bg-white/12 p-6 sm:p-7 backdrop-blur-xl shadow-[0_22px_54px_rgba(6,22,40,0.28),inset_0_1px_0_rgba(255,255,255,0.18)]">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-cyan-200/90">
                YOUR DOCTOR
              </p>

              <div className="mt-4 flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-200/35 bg-[#113557]/80 text-cyan-100">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 19.5c.8-3.3 3.5-5 7-5s6.2 1.7 7 5" />
                  </svg>
                </span>
                <div>
                  <h3 className="text-[18px] font-semibold text-white">{DOCTOR_PROFILE.name}</h3>
                  <p className="text-[13px] font-medium text-cyan-100">
                    {DOCTOR_PROFILE.credentials}
                  </p>
                </div>
              </div>

              <p className="mt-4 rounded-xl border border-white/16 bg-[#0f2f4f]/50 px-4 py-2.5 text-[13.5px] font-medium text-white/90">
                {DOCTOR_PROFILE.center}
              </p>

              <div className="mt-5 border-t border-white/14 pt-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-cyan-100/80">
                  Clinic Timings
                </p>
                <ul className="mt-2 space-y-1.5 text-[13px] leading-[1.55] text-white/84">
                  {DOCTOR_PROFILE.hoursSummary.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 border-t border-white/14 pt-4">
                <a
                  href={DOCTOR_PROFILE.phoneHref}
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-cyan-100 hover:text-white transition-colors"
                >
                  <span>Call {DOCTOR_PROFILE.phoneDisplay}</span>
                </a>
              </div>
            </div>

            {!isSubmitted && (
              <div className="rounded-[28px] border border-cyan-200/25 bg-[#0f2e4c]/65 p-6 backdrop-blur-xl">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-cyan-200/85">
                  Selected So Far
                </p>
                <dl className="mt-3.5 space-y-3 text-[13.5px]">
                  <div className="flex justify-between gap-3 border-b border-white/10 pb-2">
                    <dt className="text-white/60">Email</dt>
                    <dd className="font-medium text-white text-right truncate max-w-[180px]">
                      {patient.email.trim() || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-white/10 pb-2">
                    <dt className="text-white/60">Patient</dt>
                    <dd className="font-medium text-white text-right truncate max-w-[180px]">
                      {patient.fullName.trim() || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-white/10 pb-2">
                    <dt className="text-white/60">Treatment</dt>
                    <dd className="font-medium text-cyan-100 text-right">
                      {selectedTreatment || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-white/10 pb-2">
                    <dt className="text-white/60">Date</dt>
                    <dd className="font-medium text-white text-right">
                      {selectedDate ? formatIsoDateReadable(selectedDate) : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-white/60">Time</dt>
                    <dd className="font-medium text-white text-right">
                      {selectedTime || "—"}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
