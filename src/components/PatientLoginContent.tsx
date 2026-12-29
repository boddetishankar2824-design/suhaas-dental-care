"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSignIn } from "@clerk/nextjs";
import { GoogleOAuthButton } from "@/components/GoogleOAuthButton";
import { CLINIC_INFO } from "@/data/contact";
import { isClerkClientConfigured } from "@/lib/clerk-config";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface LoginFormUIProps {
  clerkConfigured: boolean;
  email: string;
  password: string;
  showPassword: boolean;
  isBusy: boolean;
  googleLoading: boolean;
  isValid: boolean;
  errorMessage: string | null;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onGoogleLogin: () => void;
}

function LoginLayoutCard({
  clerkConfigured,
  email,
  password,
  showPassword,
  isBusy,
  googleLoading,
  isValid,
  errorMessage,
  onEmailChange,
  onPasswordChange,
  onTogglePassword,
  onSubmit,
  onGoogleLogin,
}: LoginFormUIProps) {
  return (
    <section className="relative flex-1 flex items-center overflow-x-clip bg-gradient-to-b from-[#f4f9fd] via-white to-[#eef6fc] px-5 py-12 text-[#0c233c] sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[380px] w-[620px] -translate-x-1/2 rounded-full bg-cyan-200/25 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-[460px] rounded-[28px] border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-9 shadow-[0_24px_70px_rgba(14,47,82,0.08)]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0b5c80]">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
            Patient Sign In
          </div>
          <h1 className="mt-4 text-[26px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#0a233f]">
            Welcome back
          </h1>
          <p className="mt-1.5 text-[14px] text-slate-500">
            Sign in to access your {CLINIC_INFO.name} patient portal.
          </p>
        </div>

        {!clerkConfigured && (
          <div
            role="status"
            className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-[13px] leading-[1.55] text-amber-900"
          >
            Add your Clerk keys in{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[12px]">
              .env.local
            </code>{" "}
            to enable live patient sign-in.
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-800"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6">
          <GoogleOAuthButton
            loading={googleLoading}
            disabled={isBusy || !clerkConfigured}
            onClick={onGoogleLogin}
          />
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-[13px] font-semibold text-[#113154]"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              disabled={isBusy}
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:border-cyan-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-cyan-500/12"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-[13px] font-semibold text-[#113154]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                disabled={isBusy}
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                placeholder="Enter your password"
                className="block w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-4 pr-11 text-[15px] text-[#0a233f] placeholder:text-slate-400 transition-all focus:border-cyan-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-cyan-500/12"
              />
              <button
                type="button"
                onClick={onTogglePassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 hover:text-[#0c5d87]"
              >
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
                  {showPassword ? (
                    <>
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-5 0-9.27-3.11-11-8 1-2.84 2.86-5.15 5.2-6.56" />
                      <path d="M1 1l22 22" />
                    </>
                  ) : (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!isValid || isBusy || !clerkConfigured}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#0e3f69] via-[#0c5d87] to-[#0891b2] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_30px_rgba(8,145,178,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(8,145,178,0.28)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-500/30"
          >
            {isBusy ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-[14px] text-slate-600">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#0c5d87] underline underline-offset-4 hover:text-[#0891b2] transition-colors"
          >
            Sign up
          </Link>
        </p>
      </div>
    </section>
  );
}

function ClerkLoginFlow() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const signInRef = useRef(signIn);
  const finalizingRef = useRef(false);

  useEffect(() => {
    signInRef.current = signIn;
  }, [signIn]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        setEmail((prev) => (prev.trim().length === 0 ? prefillEmail : prev));
      }
      if (oauthError) {
        setErrorMessage(oauthError);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const isValid = EMAIL_REGEX.test(email.trim()) && password.length >= 1;
  const isBusy = submitting || googleLoading || fetchStatus === "fetching";

  const finalizeSignIn = async () => {
    if (finalizingRef.current) return;
    finalizingRef.current = true;
    try {
      const { error: finalizeError } = await signInRef.current.finalize({
        navigate: ({ session, decorateUrl }) => {
          if (session?.currentTask) return;
          const destination = decorateUrl("/dashboard");
          window.location.assign(destination);
        },
      });
      if (finalizeError) {
        finalizingRef.current = false;
        setErrorMessage(
          finalizeError.longMessage ||
            finalizeError.message ||
            "Unable to complete sign-in."
        );
      }
    } catch {
      finalizingRef.current = false;
      setErrorMessage("Unable to complete sign-in. Please try again.");
    }
  };

  useEffect(() => {
    if (signIn?.status === "complete" && !finalizingRef.current) {
      void finalizeSignIn();
    }
  }, [signIn?.status]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isBusy) return;

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const { error: signInError } = await signInRef.current.password({
        emailAddress: email.trim(),
        password,
      });

      await new Promise((r) => setTimeout(r, 50));

      if (signInError) {
        setErrorMessage(
          signInError.longMessage ||
            signInError.message ||
            errors?.fields?.identifier?.message ||
            errors?.fields?.password?.message ||
            "Invalid email or password. Please check your credentials."
        );
        return;
      }

      if (signInRef.current?.status === "complete") {
        await finalizeSignIn();
        return;
      }

      setErrorMessage(
        "Additional verification steps are required to complete sign-in."
      );
    } catch {
      setErrorMessage("Unable to sign in right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isBusy || googleLoading) return;
    setGoogleLoading(true);
    setErrorMessage(null);

    try {
      const { error: ssoError } = await signInRef.current.sso({
        strategy: "oauth_google",
        redirectUrl: "/dashboard",
        redirectCallbackUrl: "/sso-callback?intent=signIn",
      });

      if (ssoError) {
        setErrorMessage(
          ssoError.longMessage ||
            ssoError.message ||
            "Unable to start Google sign-in. Please try again."
        );
        setGoogleLoading(false);
      }
    } catch {
      setErrorMessage("Unable to start Google sign-in right now. Please try again.");
      setGoogleLoading(false);
    }
  };

  return (
    <LoginLayoutCard
      clerkConfigured
      email={email}
      password={password}
      showPassword={showPassword}
      isBusy={isBusy}
      googleLoading={googleLoading}
      isValid={isValid}
      errorMessage={errorMessage}
      onEmailChange={(v) => {
        setEmail(v);
        if (errorMessage) setErrorMessage(null);
      }}
      onPasswordChange={(v) => {
        setPassword(v);
        if (errorMessage) setErrorMessage(null);
      }}
      onTogglePassword={() => setShowPassword((prev) => !prev)}
      onSubmit={handleSubmit}
      onGoogleLogin={() => void handleGoogleLogin()}
    />
  );
}

function UnconfiguredLoginFallback() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <LoginLayoutCard
      clerkConfigured={false}
      email={email}
      password={password}
      showPassword={showPassword}
      isBusy={false}
      googleLoading={false}
      isValid={EMAIL_REGEX.test(email.trim()) && password.length >= 1}
      errorMessage={null}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onTogglePassword={() => setShowPassword((prev) => !prev)}
      onSubmit={(e) => e.preventDefault()}
      onGoogleLogin={() => {}}
    />
  );
}

export function PatientLoginContent() {
  if (!isClerkClientConfigured()) {
    return <UnconfiguredLoginFallback />;
  }
  return <ClerkLoginFlow />;
}
