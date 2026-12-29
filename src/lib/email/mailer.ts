import { Resend } from "resend";
import { normalizeEmail } from "@/lib/appointment-validation";

export interface EmailConfigStatus {
  configured: boolean;
  hasApiKey: boolean;
  hasSender: boolean;
  isSandboxSender: boolean;
  reason?: string;
}

export interface EmailSendParams {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

/**
 * Distinguishes provider API acceptance ("queued_with_provider") from actual
 * recipient inbox delivery (which requires verified DNS + provider webhooks).
 */
export type EmailDeliveryResult =
  | {
      accepted: true;
      deliveryState: "queued_with_provider";
      provider: "resend" | "custom-transport";
      messageId: string | null;
    }
  | {
      accepted: false;
      skipped?: boolean;
      retryable: boolean;
      reason: string;
    };

export type EmailTransport = (
  params: EmailSendParams
) => Promise<EmailDeliveryResult>;

let cachedResendClient: { apiKey: string; client: Resend } | null = null;

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("email/mailer must never be imported or executed in browser code.");
  }
}

function isPlaceholder(value: string, placeholders: string[]): boolean {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return true;
  return placeholders.some((item) => normalized === item.toLowerCase());
}

function extractSenderEmail(rawFrom: string): string {
  const trimmed = rawFrom.trim();
  const angleMatch = trimmed.match(/<([^<>]+)>/);
  const candidate = angleMatch ? angleMatch[1] : trimmed;
  return normalizeEmail(candidate);
}

export function isValidEmailAddress(rawEmail: string): boolean {
  const clean = normalizeEmail(rawEmail);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

/**
 * Checks whether Resend server credentials and sender identity are configured.
 * Never returns or logs secret key values.
 */
export function getEmailConfigStatus(): EmailConfigStatus {
  assertServerOnly();

  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const emailFrom = process.env.EMAIL_FROM?.trim() ?? "";

  const hasApiKey =
    !isPlaceholder(apiKey, ["YOUR_RESEND_API_KEY", "re_your_api_key"]) &&
    apiKey.length >= 10;

  const senderEmail = extractSenderEmail(emailFrom);
  const hasSender =
    !isPlaceholder(emailFrom, [
      "YOUR_EMAIL_FROM",
      "appointments@your-verified-domain.com",
      "Suhaas Dental Care <appointments@your-verified-domain.com>",
    ]) && isValidEmailAddress(senderEmail);

  const isSandboxSender = senderEmail.endsWith("@resend.dev");

  if (!hasApiKey && !hasSender) {
    return {
      configured: false,
      hasApiKey: false,
      hasSender: false,
      isSandboxSender: false,
      reason: "Email provider API key and sender address are not configured.",
    };
  }

  if (!hasApiKey) {
    return {
      configured: false,
      hasApiKey: false,
      hasSender,
      isSandboxSender,
      reason: "Email provider API key is not configured.",
    };
  }

  if (!hasSender) {
    return {
      configured: false,
      hasApiKey,
      hasSender: false,
      isSandboxSender: false,
      reason:
        "Verified sender email address is not configured.",
    };
  }

  return {
    configured: true,
    hasApiKey: true,
    hasSender: true,
    isSandboxSender,
  };
}

function getResendClient(apiKey: string): Resend {
  if (!cachedResendClient || cachedResendClient.apiKey !== apiKey) {
    cachedResendClient = {
      apiKey,
      client: new Resend(apiKey),
    };
  }
  return cachedResendClient.client;
}

/**
 * Submits a transactional email to Resend (or a test transport).
 * Returning `accepted: true` indicates Resend accepted the message for queued
 * transmission — NOT final recipient inbox delivery. Never throws.
 */
export async function sendTransactionalEmail(
  params: EmailSendParams,
  transport?: EmailTransport
): Promise<EmailDeliveryResult> {
  assertServerOnly();

  const recipient = normalizeEmail(params.to);
  if (!isValidEmailAddress(recipient)) {
    return {
      accepted: false,
      skipped: true,
      retryable: false,
      reason: "Recipient email address is missing or invalid.",
    };
  }

  const normalizedParams: EmailSendParams = {
    ...params,
    to: recipient,
  };

  if (transport) {
    try {
      return await transport(normalizedParams);
    } catch (error) {
      return {
        accepted: false,
        retryable: true,
        reason:
          error instanceof Error
            ? error.message
            : "Custom email transport failed unexpectedly.",
      };
    }
  }

  const config = getEmailConfigStatus();
  if (!config.configured) {
    return {
      accepted: false,
      skipped: true,
      retryable: true,
      reason: config.reason ?? "Email provider is not configured.",
    };
  }

  const apiKey = process.env.RESEND_API_KEY!.trim();
  const from = process.env.EMAIL_FROM!.trim();

  try {
    const resend = getResendClient(apiKey);
    const response = await resend.emails.send({
      from,
      to: [recipient],
      subject: params.subject,
      html: params.html,
      text: params.text,
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    });

    if (response.error) {
      return {
        accepted: false,
        retryable: true,
        reason:
          response.error.message ||
          "Email provider rejected the submission.",
      };
    }

    return {
      accepted: true,
      deliveryState: "queued_with_provider",
      provider: "resend",
      messageId: response.data?.id ?? null,
    };
  } catch (error) {
    return {
      accepted: false,
      retryable: true,
      reason:
        error instanceof Error
          ? error.message
          : "Network error while contacting email provider.",
    };
  }
}
