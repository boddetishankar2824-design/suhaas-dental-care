import { NextRequest, NextResponse } from "next/server";
import {
  escapeSqlLikePattern,
  normalizeEmail,
} from "@/lib/appointment-validation";
import {
  getSupabaseAdminClient,
  getSupabaseAdminConfigStatus,
} from "@/lib/supabase-admin";

export const maxDuration = 30;

const MAX_REQUEST_BYTES = 4 * 1024;
const MAX_EMAIL_CHARS = 160;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 30;
const ipCheckLog = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isLoopbackIp(ip: string): boolean {
  return ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
}

function isCheckRateLimited(ip: string): boolean {
  if (ip === "unknown" || isLoopbackIp(ip)) return false;
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const recent = (ipCheckLog.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipCheckLog.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipCheckLog.set(ip, recent);

  if (ipCheckLog.size > 500) {
    for (const [key, timestamps] of ipCheckLog.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) ipCheckLog.delete(key);
    }
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
        return NextResponse.json(
          { success: false, error: "Request payload is too large." },
          { status: 413, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
      return NextResponse.json(
        { success: false, error: "Request payload is too large." },
        { status: 413, headers: { "Cache-Control": "no-store" } }
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "Invalid email verification request." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rawEmail = (body as Record<string, unknown>).email;
    const trimmedEmail = typeof rawEmail === "string" ? rawEmail.trim() : "";
    const normalizedEmail = normalizeEmail(trimmedEmail);

    if (
      !normalizedEmail ||
      normalizedEmail.length > MAX_EMAIL_CHARS ||
      !EMAIL_REGEX.test(normalizedEmail)
    ) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const clientIp = getClientIp(request);
    if (isCheckRateLimited(clientIp)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Too many verification attempts. Please wait a moment and try again.",
        },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const adminConfig = getSupabaseAdminConfigStatus();
    if (!adminConfig.configured) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to verify appointments right now. Please try again or call 094923 44288.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const adminClient = getSupabaseAdminClient();

    // Check only active ('pending' | 'confirmed') appointments; never expose appointment PII
    const { data: rows, error: queryError } = await adminClient
      .from("appointments")
      .select("id, email")
      .in("status", ["pending", "confirmed"])
      .ilike("email", escapeSqlLikePattern(normalizedEmail));

    if (queryError) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to check existing appointments right now. Please retry.",
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    const hasActiveAppointment = (rows ?? []).some(
      (row) => row.email && normalizeEmail(row.email) === normalizedEmail
    );

    return NextResponse.json(
      {
        success: true,
        hasActiveAppointment,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error:
          "Something went wrong while verifying your email. Please try again.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
