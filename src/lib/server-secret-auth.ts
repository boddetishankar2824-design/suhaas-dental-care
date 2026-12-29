import crypto from "node:crypto";
import type { NextRequest } from "next/server";

export type SecretAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 429 | 503; error: string };

const MIN_SECRET_LENGTH = 16;
const AUTH_FAILURE_WINDOW_MS = 5 * 60 * 1000;
const AUTH_FAILURE_MAX = 10;
const failedAuthLog = new Map<string, number[]>();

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

function isFailedAuthRateLimited(ip: string): boolean {
  if (ip === "unknown" || isLoopbackIp(ip)) return false;
  const now = Date.now();
  const cutoff = now - AUTH_FAILURE_WINDOW_MS;
  const recent = (failedAuthLog.get(ip) ?? []).filter((ts) => ts > cutoff);
  return recent.length >= AUTH_FAILURE_MAX;
}

function recordFailedAuthAttempt(ip: string): void {
  if (ip === "unknown" || isLoopbackIp(ip)) return;
  const now = Date.now();
  const cutoff = now - AUTH_FAILURE_WINDOW_MS;
  const recent = (failedAuthLog.get(ip) ?? []).filter((ts) => ts > cutoff);
  recent.push(now);
  failedAuthLog.set(ip, recent);

  if (failedAuthLog.size > 500) {
    for (const [key, timestamps] of failedAuthLog.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        failedAuthLog.delete(key);
      }
    }
  }
}

function timingSafeMatch(provided: string, expected: string): boolean {
  const digestA = crypto.createHash("sha256").update(provided, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(expected, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Verifies a server-side secret passed via Authorization: Bearer <token>
 * (or optional fallback header) using SHA-256 constant-time comparison,
 * minimum secret length enforcement, and brute-force backoff.
 */
export function verifyBearerOrHeaderSecret(
  request: NextRequest,
  envVarName: string,
  optionalHeaderName?: string
): SecretAuthResult {
  const expected = process.env[envVarName]?.trim() ?? "";
  if (
    !expected ||
    expected.startsWith("YOUR_") ||
    expected.length < MIN_SECRET_LENGTH
  ) {
    return {
      ok: false,
      status: 503,
      error: "Service endpoint is not configured.",
    };
  }

  const clientIp = getClientIp(request);
  if (isFailedAuthRateLimited(clientIp)) {
    return {
      ok: false,
      status: 429,
      error: "Too many failed authentication attempts. Please try again later.",
    };
  }

  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  let token = "";

  if (authHeader.toLowerCase().startsWith("bearer ")) {
    token = authHeader.slice(7).trim();
  } else if (optionalHeaderName) {
    token = request.headers.get(optionalHeaderName)?.trim() ?? "";
  }

  if (!token || !timingSafeMatch(token, expected)) {
    recordFailedAuthAttempt(clientIp);
    return {
      ok: false,
      status: 401,
      error: "Unauthorized.",
    };
  }

  return { ok: true };
}
