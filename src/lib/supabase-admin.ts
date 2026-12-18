import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseAdminConfigStatus {
  configured: boolean;
  reason?: string;
}

let cachedAdminClient: SupabaseClient | null = null;

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error(
      "supabase-admin must never be imported or executed in browser code."
    );
  }
}

function readAdminEnv() {
  assertServerOnly();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim() ?? "";
  return { url, secretKey };
}

/**
 * Validates server-only Supabase admin credentials without exposing secret values.
 */
export function getSupabaseAdminConfigStatus(): SupabaseAdminConfigStatus {
  const { url, secretKey } = readAdminEnv();

  if (!url || url === "YOUR_PROJECT_URL") {
    return {
      configured: false,
      reason: "NEXT_PUBLIC_SUPABASE_URL is not configured.",
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return {
      configured: false,
      reason: "NEXT_PUBLIC_SUPABASE_URL is not a valid URL.",
    };
  }

  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    return {
      configured: false,
      reason: "NEXT_PUBLIC_SUPABASE_URL must use http:// or https://.",
    };
  }

  if (!secretKey || secretKey === "YOUR_SUPABASE_SECRET_KEY") {
    return {
      configured: false,
      reason: "SUPABASE_SECRET_KEY is not configured.",
    };
  }

  if (secretKey.startsWith("sb_publishable_")) {
    return {
      configured: false,
      reason:
        "SUPABASE_SECRET_KEY must be a server secret key, not a publishable key.",
    };
  }

  return { configured: true };
}

/**
 * Creates a reusable server-only Supabase admin client with auth persistence disabled.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  assertServerOnly();

  const status = getSupabaseAdminConfigStatus();
  if (!status.configured) {
    throw new Error(`Supabase admin client unavailable: ${status.reason}`);
  }

  if (!cachedAdminClient) {
    const { url, secretKey } = readAdminEnv();
    cachedAdminClient = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return cachedAdminClient;
}
