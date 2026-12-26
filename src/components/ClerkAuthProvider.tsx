import React from "react";
import { ClerkProvider } from "@clerk/nextjs";
import {
  getClerkPublishableKey,
  isClerkClientConfigured,
} from "@/lib/clerk-config";

/**
 * Wraps the application in ClerkProvider when valid Clerk keys are present,
 * preserving Next.js 16 Cache Components and static builds before keys are added.
 */
export function ClerkAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isClerkClientConfigured()) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      publishableKey={getClerkPublishableKey()}
      signInUrl="/login"
      signUpUrl="/signup"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      {children}
    </ClerkProvider>
  );
}
