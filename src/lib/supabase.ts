import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseConfigStatus {
  configured: boolean;
  reason?: string;
}

let cachedClient: SupabaseClient | null = null;

function readEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

  return { url, publishableKey };
}

/**
 * Validates public Supabase client environment variables without throwing at import time.
 */
export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const { url, publishableKey } = readEnv();

  if (!url || url === "YOUR_PROJECT_URL") {
    return {
      configured: false,
      reason: "NEXT_PUBLIC_SUPABASE_URL is missing or still set to a placeholder.",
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

  if (!publishableKey || publishableKey === "YOUR_PUBLISHABLE_KEY") {
    return {
      configured: false,
      reason:
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing or still set to a placeholder.",
    };
  }

  if (publishableKey.startsWith("sb_secret_")) {
    return {
      configured: false,
      reason:
        "Secret keys must never be used in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    };
  }

  return { configured: true };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigStatus().configured;
}

/**
 * Creates a fresh Supabase client using public project URL and publishable key.
 */
export function createSupabaseClient(): SupabaseClient {
  const status = getSupabaseConfigStatus();
  if (!status.configured) {
    throw new Error(`Supabase client cannot initialize: ${status.reason}`);
  }

  const { url, publishableKey } = readEnv();
  return createClient(url, publishableKey);
}

/**
 * Returns a reusable singleton Supabase client for browser and server components.
 */
export function getSupabaseClient(): SupabaseClient {
  if (!cachedClient) {
    cachedClient = createSupabaseClient();
  }
  return cachedClient;
}

/**
 * Optional pre-initialized client when valid credentials are present in env;
 * null when placeholders are still configured.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? getSupabaseClient()
  : null;
