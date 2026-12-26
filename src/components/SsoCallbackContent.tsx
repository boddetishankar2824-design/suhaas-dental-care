"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HandleSSOCallback, useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import { isClerkClientConfigured } from "@/lib/clerk-config";

function ClerkCallbackHandler() {
  const router = useRouter();
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();

  const getOriginRoute = () => {
    const intent =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("intent")
        : null;
    return intent === "signIn" ? "/login" : "/signup";
  };

  const buildErrorUrl = (route: "/login" | "/signup", fallback: string) => {
    const extError =
      signUp?.verifications?.externalAccount?.error?.longMessage ||
      signUp?.verifications?.externalAccount?.error?.message ||
      signIn?.firstFactorVerification?.error?.longMessage ||
      signIn?.firstFactorVerification?.error?.message;
    const urlError =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("error_description") ||
          new URLSearchParams(window.location.search).get("error")
        : null;

    let message = extError || fallback;
    if (!extError && urlError) {
      if (urlError.toLowerCase().includes("access_denied")) {
        message = "Google sign-in was cancelled. You can try again anytime.";
      } else {
        message = urlError;
      }
    }
    return `${route}?oauth_error=${encodeURIComponent(message)}`;
  };

  // Catch explicit OAuth cancellation or stalled callback when provider returns an error
  useEffect(() => {
    if (!clerk.loaded) return;

    const params = new URLSearchParams(window.location.search);
    const urlError = params.get("error");
    const extStatus = signUp?.verifications?.externalAccount?.status;
    const firstFactorStatus = signIn?.firstFactorVerification?.status;

    if (
      urlError ||
      extStatus === "failed" ||
      extStatus === "expired" ||
      firstFactorStatus === "failed" ||
      firstFactorStatus === "expired"
    ) {
      const origin = getOriginRoute();
      router.replace(
        buildErrorUrl(
          origin,
          "Google authentication could not be completed. Please try again."
        )
      );
      return;
    }

    const fallbackTimer = setTimeout(() => {
      if (
        signIn?.status !== "complete" &&
        signUp?.status !== "complete" &&
        !clerk.session
      ) {
        const origin = getOriginRoute();
        router.replace(
          buildErrorUrl(
            origin,
            "Google authentication could not be completed. Please try again."
          )
        );
      }
    }, 6000);

    return () => clearTimeout(fallbackTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clerk.loaded, signIn?.status, signUp?.status]);

  return (
    <HandleSSOCallback
      navigateToApp={({ session, decorateUrl }) => {
        if (session?.currentTask) return;
        const destination = decorateUrl("/dashboard");
        if (destination.startsWith("http")) {
          window.location.href = destination;
        } else {
          router.replace(destination);
        }
      }}
      navigateToSignIn={() => {
        router.replace(
          buildErrorUrl(
            "/login",
            "Google authentication was cancelled or requires another step."
          )
        );
      }}
      navigateToSignUp={() => {
        router.replace(
          buildErrorUrl(
            "/signup",
            "Google authentication was cancelled or could not be completed."
          )
        );
      }}
    />
  );
}

export function SsoCallbackContent() {
  const configured = isClerkClientConfigured();

  return (
    <section className="flex flex-1 items-center justify-center bg-gradient-to-b from-[#f4f9fd] via-white to-[#eef6fc] px-5 py-16 text-[#0c233c]">
      <div className="w-full max-w-[420px] rounded-[28px] border border-slate-200/90 bg-white p-8 text-center shadow-[0_24px_70px_rgba(14,47,82,0.08)]">
        <div
          aria-hidden="true"
          className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-sky-100 border-t-[#0891b2]"
        />
        <h1 className="mt-5 text-[20px] font-semibold tracking-[-0.02em] text-[#0a233f]">
          Completing Google sign-in
        </h1>
        <p className="mt-1.5 text-[14px] text-slate-500">
          Please wait while we verify your session and redirect you safely.
        </p>
        {configured && (
          <div className="mt-4">
            <ClerkCallbackHandler />
          </div>
        )}
      </div>
    </section>
  );
}
