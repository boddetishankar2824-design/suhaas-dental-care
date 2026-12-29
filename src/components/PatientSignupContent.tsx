"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSignUp } from "@clerk/nextjs";
import { GoogleOAuthButton } from "@/components/GoogleOAuthButton";
import { CLINIC_INFO } from "@/data/contact";
import { isClerkClientConfigured } from "@/lib/clerk-config";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RESEND_COOLDOWN_SECONDS = 30;

interface SignupFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface TouchedFields {
  fullName: boolean;
  email: boolean;
  password: boolean;
  confirmPassword: boolean;
}

interface ParsedClerkFailure {
  code: string;
  message: string;
  isExistingAccount: boolean;
}

function splitFullName(fullName: string): {
  firstName: string;
  lastName?: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "" };
  if (parts.length === 1) return { firstName: parts[0] };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function validateSignupFields(values: SignupFormValues) {
  const trimmedName = values.fullName.trim();
  const trimmedEmail = values.email.trim();

  const errors: Partial<Record<keyof SignupFormValues, string>> = {};

  if (!trimmedName) {
    errors.fullName = "Please enter your full name.";
  } else if (trimmedName.length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  } else if (trimmedName.length > 100) {
    errors.fullName = "Full name must be under 100 characters.";
  } else if (!/[a-zA-Z]/.test(trimmedName)) {
    errors.fullName = "Please enter a valid full name.";
  }

  if (!trimmedEmail) {
    errors.email = "Please enter your email address.";
  } else if (trimmedEmail.length > 160 || !EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Please create a password.";
  } else if (values.password.length < 8) {
    errors.password = "Password must be at least 8 characters long.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

function extractClerkError(
  directError: { code?: string; message?: string; longMessage?: string } | null | undefined,
  hookErrors: {
    fields?: {
      emailAddress?: { code?: string; message?: string; longMessage?: string } | null;
      password?: { code?: string; message?: string; longMessage?: string } | null;
      firstName?: { code?: string; message?: string; longMessage?: string } | null;
      lastName?: { code?: string; message?: string; longMessage?: string } | null;
      code?: { code?: string; message?: string; longMessage?: string } | null;
      captcha?: { code?: string; message?: string; longMessage?: string } | null;
    };
    global?: Array<{ code?: string; message?: string; longMessage?: string }> | null;
  }
): ParsedClerkFailure | null {
  const candidates = [
    directError,
    hookErrors?.fields?.emailAddress,
    hookErrors?.fields?.password,
    hookErrors?.fields?.code,
    hookErrors?.fields?.firstName,
    hookErrors?.fields?.lastName,
    hookErrors?.fields?.captcha,
    ...(hookErrors?.global ?? []),
  ].filter(Boolean) as Array<{ code?: string; message?: string; longMessage?: string }>;

  if (candidates.length === 0) return null;

  const first = candidates[0];
  const code = (first.code ?? "").toLowerCase();
  const rawMessage = first.longMessage || first.message || "";
  const lower = rawMessage.toLowerCase();

  const isExistingAccount =
    code === "form_identifier_exists" ||
    lower.includes("already exists") ||
    lower.includes("already registered") ||
    lower.includes("is taken") ||
    lower.includes("try another");

  if (isExistingAccount) {
    return {
      code: "form_identifier_exists",
      message: "This email is already registered. Please sign in to continue.",
      isExistingAccount: true,
    };
  }

  if (code === "form_code_incorrect" || lower.includes("incorrect code")) {
    return {
      code: code || "form_code_incorrect",
      message: "Incorrect verification code. Please check your email and try again.",
      isExistingAccount: false,
    };
  }

  if (
    code === "verification_expired" ||
    code === "verification_failed" ||
    lower.includes("expired") ||
    lower.includes("too many failed attempts")
  ) {
    return {
      code: code || "verification_expired",
      message:
        "This verification code has expired or reached maximum attempts. Please request a new code.",
      isExistingAccount: false,
    };
  }

  if (code === "form_param_format_invalid" && lower.includes("email")) {
    return {
      code,
      message: "Please enter a valid email address.",
      isExistingAccount: false,
    };
  }

  return {
    code,
    message: rawMessage || "We could not complete registration. Please try again.",
    isExistingAccount: false,
  };
}

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4.5 w-4.5"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-5 0-9.27-3.11-11-8 1-2.84 2.86-5.15 5.2-6.56" />
      <path d="M9.9 4.24A10.74 10.74 0 0 1 12 4c5 0 9.27 3.11 11 8a11.18 11.18 0 0 1-2.64 4.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <path d="M1 1l22 22" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4.5 w-4.5"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

interface SignupFormUIProps {
  clerkConfigured: boolean;
  isBusy: boolean;
  googleLoading: boolean;
  step: "register" | "verify";
  values: SignupFormValues;
  touched: TouchedFields;
  validationErrors: Partial<Record<keyof SignupFormValues, string>>;
  isFormValid: boolean;
  showPassword: boolean;
  showConfirmPassword: boolean;
  otpCode: string;
  resendCooldown: number;
  resendNotice: string | null;
  serverError: ParsedClerkFailure | null;
  onChangeValue: (field: keyof SignupFormValues, value: string) => void;
  onBlurField: (field: keyof TouchedFields) => void;
  onTogglePassword: () => void;
  onToggleConfirmPassword: () => void;
  onChangeOtp: (value: string) => void;
  onSubmitRegister: (e: React.FormEvent) => void;
  onSubmitVerify: (e: React.FormEvent) => void;
  onResendCode: () => void;
  onBackToRegister: () => void;
  onGoogleSignup: () => void;
}

function SignupLayoutCard({
  clerkConfigured,
  isBusy,
  googleLoading,
  step,
  values,
  touched,
  validationErrors,
  isFormValid,
  showPassword,
  showConfirmPassword,
  otpCode,
  resendCooldown,
  resendNotice,
  serverError,
  onChangeValue,
  onBlurField,
  onTogglePassword,
  onToggleConfirmPassword,
  onChangeOtp,
  onSubmitRegister,
  onSubmitVerify,
  onResendCode,
  onBackToRegister,
  onGoogleSignup,
}: SignupFormUIProps) {
  return (
    <section className="relative flex-1 overflow-x-clip bg-gradient-to-b from-[#f4f9fd] via-white to-[#eef6fc] text-[#0c233c]">
      {/* Soft luminous clinical accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-cyan-200/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-[340px] w-[420px] rounded-full bg-sky-200/25 blur-3xl"
      />

      <div className="relative mx-auto max-w-[1180px] px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left on desktop / Below form on mobile: Brand & Clinical Trust Panel */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50/90 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0b5c80]">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
              Patient Portal Registration
            </div>

            <h1 className="mt-5 text-[32px] sm:text-[40px] lg:text-[44px] font-semibold tracking-[-0.03em] leading-[1.1] text-[#0a233f]">
              Create your private{" "}
              <span className="bg-gradient-to-r from-[#0d5a8a] to-[#0891b2] bg-clip-text text-transparent">
                dental care
              </span>{" "}
              account.
            </h1>

            <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.65] text-slate-600">
              Sign up with email verification to access your{" "}
              {CLINIC_INFO.name} patient portal built for comfort, clarity, and
              privacy.
            </p>

            <div className="mt-8 space-y-4 border-t border-slate-200/80 pt-7">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-[#0891b2]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-4.5 w-4.5"
                    aria-hidden="true"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-[#0b2644]">
                    Protected by Email Verification
                  </p>
                  <p className="mt-0.5 text-[13.5px] leading-[1.55] text-slate-500">
                    Every account requires one-time email verification before
                    establishing an authenticated session.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-[#0891b2]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-4.5 w-4.5"
                    aria-hidden="true"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-[#0b2644]">
                    {CLINIC_INFO.doctor}
                  </p>
                  <p className="mt-0.5 text-[13.5px] leading-[1.55] text-slate-500">
                    {CLINIC_INFO.specialization} &bull;{" "}
                    {CLINIC_INFO.addressLines[2]}
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/book-appointment"
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#0c5d87] hover:text-[#0891b2] transition-colors"
                >
                  Prefer booking directly as a guest? Visit Book Appointment
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right on desktop / First above fold on mobile: Registration / OTP Verification Card */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="mx-auto w-full max-w-[540px] rounded-[28px] border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-10 shadow-[0_24px_70px_rgba(14,47,82,0.08)]">
              {!clerkConfigured && (
                <div
                  role="status"
                  className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-[13px] leading-[1.55] text-amber-900"
                >
                  <p className="font-semibold">Clerk Setup Required</p>
                  <p className="mt-0.5 text-amber-800">
                    Add your{" "}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[12px]">
                      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
                    </code>{" "}
                    and{" "}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[12px]">
                      CLERK_SECRET_KEY
                    </code>{" "}
                    to{" "}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[12px]">
                      .env.local
                    </code>{" "}
                    to activate live patient registration and email OTP
                    verification.
                  </p>
                </div>
              )}

              {step === "register" ? (
                <>
                  <div>
                    <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#0a233f]">
                      Sign up
                    </h2>
                    <p className="mt-1.5 text-[14px] text-slate-500">
                      Fill in your details to receive your email verification
                      code.
                    </p>
                  </div>

                  {serverError && (
                    <div
                      role="alert"
                      className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-[13.5px] leading-[1.55] text-rose-800"
                    >
                      <p>{serverError.message}</p>
                      {serverError.isExistingAccount && (
                        <Link
                          href="/login"
                          className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[#0b5c80] underline underline-offset-4 hover:text-[#0891b2]"
                        >
                          Sign in to your account
                          <span aria-hidden="true">&rarr;</span>
                        </Link>
                      )}
                    </div>
                  )}

                  <div className="mt-6">
                    <GoogleOAuthButton
                      loading={googleLoading}
                      disabled={isBusy || !clerkConfigured}
                      onClick={onGoogleSignup}
                    />
                  </div>

                  <form
                    onSubmit={onSubmitRegister}
                    noValidate
                    className="space-y-4.5"
                  >
                    {/* 1. Full Name */}
                    <div>
                      <label
                        htmlFor="signup-fullname"
                        className="block text-[13px] font-semibold text-[#113154]"
                      >
                        Full Name
                      </label>
                      <input
                        id="signup-fullname"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        required
                        disabled={isBusy}
                        value={values.fullName}
                        onChange={(e) => onChangeValue("fullName", e.target.value)}
                        onBlur={() => onBlurField("fullName")}
                        placeholder="e.g. Ananya Sharma"
                        aria-invalid={Boolean(touched.fullName && validationErrors.fullName)}
                        className={`mt-1.5 block w-full rounded-xl border bg-slate-50/70 px-4 py-3 text-[15px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-4 ${touched.fullName && validationErrors.fullName
                            ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/10"
                            : "border-slate-200 focus:border-cyan-500 focus:ring-cyan-500/12"
                          }`}
                      />
                      {touched.fullName && validationErrors.fullName && (
                        <p className="mt-1.5 text-[12.5px] font-medium text-rose-600">
                          {validationErrors.fullName}
                        </p>
                      )}
                    </div>

                    {/* 2. Email Address */}
                    <div>
                      <label
                        htmlFor="signup-email"
                        className="block text-[13px] font-semibold text-[#113154]"
                      >
                        Email Address
                      </label>
                      <input
                        id="signup-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        disabled={isBusy}
                        value={values.email}
                        onChange={(e) => onChangeValue("email", e.target.value)}
                        onBlur={() => onBlurField("email")}
                        placeholder="you@example.com"
                        aria-invalid={Boolean(touched.email && validationErrors.email)}
                        className={`mt-1.5 block w-full rounded-xl border bg-slate-50/70 px-4 py-3 text-[15px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-4 ${touched.email && validationErrors.email
                            ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/10"
                            : "border-slate-200 focus:border-cyan-500 focus:ring-cyan-500/12"
                          }`}
                      />
                      {touched.email && validationErrors.email && (
                        <p className="mt-1.5 text-[12.5px] font-medium text-rose-600">
                          {validationErrors.email}
                        </p>
                      )}
                    </div>

                    {/* 3. Password */}
                    <div>
                      <label
                        htmlFor="signup-password"
                        className="block text-[13px] font-semibold text-[#113154]"
                      >
                        Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="signup-password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          disabled={isBusy}
                          value={values.password}
                          onChange={(e) => onChangeValue("password", e.target.value)}
                          onBlur={() => onBlurField("password")}
                          placeholder="Minimum 8 characters"
                          aria-invalid={Boolean(touched.password && validationErrors.password)}
                          className={`block w-full rounded-xl border bg-slate-50/70 py-3 pl-4 pr-11 text-[15px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-4 ${touched.password && validationErrors.password
                              ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/10"
                              : "border-slate-200 focus:border-cyan-500 focus:ring-cyan-500/12"
                            }`}
                        />
                        <button
                          type="button"
                          onClick={onTogglePassword}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-[#0c5d87] focus:outline-none focus-visible:text-[#0891b2]"
                        >
                          <EyeIcon visible={showPassword} />
                        </button>
                      </div>
                      {touched.password && validationErrors.password ? (
                        <p className="mt-1.5 text-[12.5px] font-medium text-rose-600">
                          {validationErrors.password}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-[12px] text-slate-400">
                          Use at least 8 characters with a strong mix of letters
                          and numbers.
                        </p>
                      )}
                    </div>

                    {/* 4. Confirm Password */}
                    <div>
                      <label
                        htmlFor="signup-confirm-password"
                        className="block text-[13px] font-semibold text-[#113154]"
                      >
                        Confirm Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="signup-confirm-password"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          disabled={isBusy}
                          value={values.confirmPassword}
                          onChange={(e) =>
                            onChangeValue("confirmPassword", e.target.value)
                          }
                          onBlur={() => onBlurField("confirmPassword")}
                          placeholder="Re-enter your password"
                          aria-invalid={Boolean(
                            touched.confirmPassword && validationErrors.confirmPassword
                          )}
                          className={`block w-full rounded-xl border bg-slate-50/70 py-3 pl-4 pr-11 text-[15px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-4 ${touched.confirmPassword && validationErrors.confirmPassword
                              ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500/10"
                              : "border-slate-200 focus:border-cyan-500 focus:ring-cyan-500/12"
                            }`}
                        />
                        <button
                          type="button"
                          onClick={onToggleConfirmPassword}
                          aria-label={
                            showConfirmPassword
                              ? "Hide confirm password"
                              : "Show confirm password"
                          }
                          className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-[#0c5d87] focus:outline-none focus-visible:text-[#0891b2]"
                        >
                          <EyeIcon visible={showConfirmPassword} />
                        </button>
                      </div>
                      {touched.confirmPassword && validationErrors.confirmPassword && (
                        <p className="mt-1.5 text-[12.5px] font-medium text-rose-600">
                          {validationErrors.confirmPassword}
                        </p>
                      )}
                    </div>

                    {/* Clerk Smart CAPTCHA mount point */}
                    <div id="clerk-captcha" className="empty:hidden" />

                    <button
                      type="submit"
                      disabled={!isFormValid || isBusy || !clerkConfigured}
                      className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] via-[#0c5d87] to-[#0891b2] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_30px_rgba(8,145,178,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(8,145,178,0.28)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-[0_12px_30px_rgba(8,145,178,0.22)] focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-500/30"
                    >
                      {isBusy ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                          />
                          <span>Creating Account...</span>
                        </>
                      ) : (
                        <span>Create Account</span>
                      )}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-[14px] text-slate-600">
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="font-semibold text-[#0c5d87] underline underline-offset-4 hover:text-[#0891b2] transition-colors"
                    >
                      Sign in
                    </Link>
                  </p>
                </>
              ) : (
                <>
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-cyan-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0891b2]">
                      Email Verification
                    </div>
                    <h2 className="mt-3 text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#0a233f]">
                      Verify your email
                    </h2>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-slate-500">
                      Enter the 6-digit verification code sent to{" "}
                      <span className="font-semibold text-[#0a233f]">
                        {values.email.trim()}
                      </span>
                      .
                    </p>
                  </div>

                  {resendNotice && (
                    <div
                      role="status"
                      className="mt-5 rounded-2xl border border-cyan-200 bg-cyan-50/80 px-4 py-3 text-[13px] font-medium text-[#0b5c80]"
                    >
                      {resendNotice}
                    </div>
                  )}

                  {serverError && (
                    <div
                      role="alert"
                      className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-[13.5px] leading-[1.55] text-rose-800"
                    >
                      {serverError.message}
                    </div>
                  )}

                  <form onSubmit={onSubmitVerify} noValidate className="mt-6 space-y-5">
                    <div>
                      <label
                        htmlFor="signup-otp"
                        className="block text-[13px] font-semibold text-[#113154]"
                      >
                        Verification Code
                      </label>
                      <input
                        id="signup-otp"
                        name="otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        disabled={isBusy}
                        value={otpCode}
                        onChange={(e) =>
                          onChangeOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        placeholder="000000"
                        className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-center font-mono text-[22px] font-semibold tracking-[0.38em] text-[#0a233f] placeholder:tracking-[0.25em] placeholder:text-slate-300 transition-all focus:border-cyan-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-cyan-500/12"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={otpCode.trim().length < 6 || isBusy}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] via-[#0c5d87] to-[#0891b2] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_30px_rgba(8,145,178,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(8,145,178,0.28)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-500/30"
                    >
                      {isBusy ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                          />
                          <span>Verifying Code...</span>
                        </>
                      ) : (
                        <span>Verify &amp; Continue</span>
                      )}
                    </button>
                  </form>

                  <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-5 text-[13.5px] sm:flex-row">
                    <button
                      type="button"
                      onClick={onResendCode}
                      disabled={resendCooldown > 0 || isBusy}
                      className="cursor-pointer font-semibold text-[#0c5d87] hover:text-[#0891b2] disabled:cursor-not-allowed disabled:text-slate-400 transition-colors"
                    >
                      {resendCooldown > 0
                        ? `Resend code in ${resendCooldown}s`
                        : "Resend verification code"}
                    </button>

                    <button
                      type="button"
                      onClick={onBackToRegister}
                      disabled={isBusy}
                      className="cursor-pointer font-medium text-slate-500 hover:text-[#0a233f] transition-colors"
                    >
                      Use a different email
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ClerkSignupFlow() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const signUpRef = useRef(signUp);
  const finalizingRef = useRef(false);

  useEffect(() => {
    signUpRef.current = signUp;
  }, [signUp]);

  const getLatestSignUp = () => signUpRef.current;

  const [step, setStep] = useState<"register" | "verify">("register");
  const [values, setValues] = useState<SignupFormValues>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [touched, setTouched] = useState<TouchedFields>({
    fullName: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [serverError, setServerError] = useState<ParsedClerkFailure | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("oauth_error");
    const prefillEmail = params.get("email")?.trim().toLowerCase() ?? "";
    const hasPrefillEmail =
      prefillEmail.length > 0 &&
      prefillEmail.length <= 160 &&
      EMAIL_REGEX.test(prefillEmail);

    if (!oauthError && !hasPrefillEmail) return;

    if (oauthError) {
      params.delete("oauth_error");
      const nextSearch = params.toString();
      window.history.replaceState(
        null,
        "",
        window.location.pathname + (nextSearch ? `?${nextSearch}` : "")
      );
    }

    const timer = window.setTimeout(() => {
      if (hasPrefillEmail) {
        setValues((prev) =>
          prev.email.trim().length === 0 ? { ...prev, email: prefillEmail } : prev
        );
      }
      if (oauthError) {
        setServerError({
          code: "oauth_error",
          message: oauthError,
          isExistingAccount: false,
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const validationErrors = validateSignupFields(values);
  const isFormValid = Object.keys(validationErrors).length === 0;
  const isBusy = submitting || googleLoading || fetchStatus === "fetching";

  const finalizeAuthenticatedSession = async () => {
    if (finalizingRef.current) return true;
    finalizingRef.current = true;
    try {
      const { error: finalizeError } = await signUpRef.current.finalize({
        navigate: ({ session, decorateUrl }) => {
          if (session?.currentTask) return;
          const destination = decorateUrl("/dashboard");
          window.location.assign(destination);
        },
      });
      if (finalizeError) {
        finalizingRef.current = false;
        setServerError(extractClerkError(finalizeError, errors));
        return false;
      }
      return true;
    } catch {
      finalizingRef.current = false;
      setServerError({
        code: "finalize_error",
        message: "Verified, but could not start your session. Please try signing in.",
        isExistingAccount: false,
      });
      return false;
    }
  };

  useEffect(() => {
    if (
      step === "verify" &&
      signUp?.status === "complete" &&
      !finalizingRef.current
    ) {
      void finalizeAuthenticatedSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, signUp?.status]);

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });

    if (!isFormValid || isBusy) return;

    setSubmitting(true);
    setServerError(null);
    setResendNotice(null);

    try {
      if (signUpRef.current?.id) {
        await signUpRef.current.reset().catch(() => { });
        await new Promise((r) => setTimeout(r, 0));
      }

      const { firstName, lastName } = splitFullName(values.fullName);
      const { error: createError } = await signUpRef.current.password({
        firstName,
        ...(lastName ? { lastName } : {}),
        emailAddress: values.email.trim(),
        password: values.password,
      });

      if (createError) {
        setServerError(extractClerkError(createError, errors));
        return;
      }

      await new Promise((r) => setTimeout(r, 50));
      if (getLatestSignUp()?.status === "complete") {
        await finalizeAuthenticatedSession();
        return;
      }

      const { error: sendError } =
        await signUpRef.current.verifications.sendEmailCode();
      await new Promise((r) => setTimeout(r, 50));
      if (sendError) {
        if (
          sendError.code === "verification_already_verified" &&
          getLatestSignUp()?.status === "complete"
        ) {
          await finalizeAuthenticatedSession();
          return;
        }
        setServerError(extractClerkError(sendError, errors));
        return;
      }

      setOtpCode("");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setStep("verify");
    } catch {
      setServerError({
        code: "unexpected_error",
        message: "Unable to create your account right now. Please try again.",
        isExistingAccount: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = otpCode.trim();
    if (cleanedCode.length < 6 || isBusy) return;

    setSubmitting(true);
    setServerError(null);

    try {
      const { error: verifyError } =
        await signUpRef.current.verifications.verifyEmailCode({
          code: cleanedCode,
        });

      await new Promise((r) => setTimeout(r, 50));

      if (verifyError) {
        const msgLower = (verifyError.message || "").toLowerCase();
        if (
          (verifyError.code === "verification_already_verified" ||
            msgLower.includes("already been verified")) &&
          signUpRef.current?.status === "complete"
        ) {
          await finalizeAuthenticatedSession();
          return;
        }
        setServerError(extractClerkError(verifyError, errors));
        return;
      }

      const latest = signUpRef.current;
      if (
        latest?.status === "complete" ||
        (latest?.verifications?.emailAddress?.status === "verified" &&
          (latest?.missingFields?.length ?? 0) === 0)
      ) {
        await finalizeAuthenticatedSession();
        return;
      }

      if (
        (latest?.missingFields?.length ?? 0) > 0 ||
        (latest?.unverifiedFields?.length ?? 0) > 0
      ) {
        const requiredItems = Array.from(
          new Set([
            ...(latest?.missingFields ?? []),
            ...(latest?.unverifiedFields ?? []),
          ])
        )
          .map((item) => item.replace(/_/g, " "))
          .join(", ");
        setServerError({
          code: "verification_incomplete",
          message: requiredItems
            ? `Your Clerk configuration still requires: ${requiredItems}. Make optional fields non-required in your Clerk Dashboard to complete email-only signup.`
            : "Additional verification details are required to complete signup.",
          isExistingAccount: false,
        });
      }
    } catch {
      setServerError({
        code: "verification_error",
        message: "Unable to verify code right now. Please try again.",
        isExistingAccount: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0 || isBusy) return;
    setSubmitting(true);
    setServerError(null);
    setResendNotice(null);

    try {
      const { error: resendError } =
        await signUpRef.current.verifications.sendEmailCode();
      if (resendError) {
        if (
          resendError.code === "verification_already_verified" &&
          signUpRef.current?.status === "complete"
        ) {
          await finalizeAuthenticatedSession();
          return;
        }
        setServerError(extractClerkError(resendError, errors));
        return;
      }
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setResendNotice(
        `A new verification code has been sent to ${values.email.trim()}.`
      );
    } catch {
      setServerError({
        code: "resend_failed",
        message: "Could not resend the verification code. Please try again.",
        isExistingAccount: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToRegister = async () => {
    if (isBusy) return;
    setServerError(null);
    setResendNotice(null);
    setOtpCode("");
    await signUpRef.current.reset().catch(() => { });
    setStep("register");
  };

  const handleGoogleSignup = async () => {
    if (isBusy || googleLoading) return;
    setGoogleLoading(true);
    setServerError(null);
    setResendNotice(null);

    try {
      if (signUpRef.current?.id) {
        await signUpRef.current.reset().catch(() => { });
        await new Promise((r) => setTimeout(r, 0));
      }

      const { error: ssoError } = await signUpRef.current.sso({
        strategy: "oauth_google",
        redirectUrl: "/dashboard",
        redirectCallbackUrl: "/sso-callback?intent=signUp",
      });

      if (ssoError) {
        setServerError(extractClerkError(ssoError, errors));
        setGoogleLoading(false);
      }
    } catch {
      setServerError({
        code: "oauth_error",
        message: "Unable to start Google sign-up right now. Please try again.",
        isExistingAccount: false,
      });
      setGoogleLoading(false);
    }
  };

  return (
    <SignupLayoutCard
      clerkConfigured
      isBusy={isBusy}
      googleLoading={googleLoading}
      step={step}
      values={values}
      touched={touched}
      validationErrors={validationErrors}
      isFormValid={isFormValid}
      showPassword={showPassword}
      showConfirmPassword={showConfirmPassword}
      otpCode={otpCode}
      resendCooldown={resendCooldown}
      resendNotice={resendNotice}
      serverError={serverError}
      onChangeValue={(field, value) => {
        setValues((prev) => ({ ...prev, [field]: value }));
        if (serverError) setServerError(null);
      }}
      onBlurField={(field) =>
        setTouched((prev) => ({ ...prev, [field]: true }))
      }
      onTogglePassword={() => setShowPassword((prev) => !prev)}
      onToggleConfirmPassword={() => setShowConfirmPassword((prev) => !prev)}
      onChangeOtp={(value) => {
        setOtpCode(value);
        if (serverError) setServerError(null);
      }}
      onSubmitRegister={handleSubmitRegister}
      onSubmitVerify={handleSubmitVerify}
      onResendCode={handleResendCode}
      onBackToRegister={() => void handleBackToRegister()}
      onGoogleSignup={() => void handleGoogleSignup()}
    />
  );
}

function UnconfiguredSignupFallback() {
  const [values, setValues] = useState<SignupFormValues>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [touched, setTouched] = useState<TouchedFields>({
    fullName: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validationErrors = validateSignupFields(values);
  const isFormValid = Object.keys(validationErrors).length === 0;

  return (
    <SignupLayoutCard
      clerkConfigured={false}
      isBusy={false}
      googleLoading={false}
      step="register"
      values={values}
      touched={touched}
      validationErrors={validationErrors}
      isFormValid={isFormValid}
      showPassword={showPassword}
      showConfirmPassword={showConfirmPassword}
      otpCode=""
      resendCooldown={0}
      resendNotice={null}
      serverError={null}
      onChangeValue={(field, value) =>
        setValues((prev) => ({ ...prev, [field]: value }))
      }
      onBlurField={(field) =>
        setTouched((prev) => ({ ...prev, [field]: true }))
      }
      onTogglePassword={() => setShowPassword((prev) => !prev)}
      onToggleConfirmPassword={() => setShowConfirmPassword((prev) => !prev)}
      onChangeOtp={() => { }}
      onSubmitRegister={(e) => e.preventDefault()}
      onSubmitVerify={(e) => e.preventDefault()}
      onResendCode={() => { }}
      onBackToRegister={() => { }}
      onGoogleSignup={() => { }}
    />
  );
}

export function PatientSignupContent() {
  if (!isClerkClientConfigured()) {
    return <UnconfiguredSignupFallback />;
  }
  return <ClerkSignupFlow />;
}
