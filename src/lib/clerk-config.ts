export function getClerkPublishableKey(): string {
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
}

/**
 * Validates that a non-placeholder Clerk publishable key (pk_test_ / pk_live_)
 * is configured without touching or exposing secret keys on the client.
 */
export function isClerkClientConfigured(): boolean {
  const pk = getClerkPublishableKey();
  if (!pk || pk === "YOUR_CLERK_PUBLISHABLE_KEY") return false;
  if (pk.startsWith("sk_")) return false;
  return pk.startsWith("pk_test_") || pk.startsWith("pk_live_");
}

/**
 * Server-side validation checking both publishable and secret keys.
 * Never import this result directly into client components.
 */
export function isClerkServerConfigured(): boolean {
  if (!isClerkClientConfigured()) return false;
  const sk = process.env.CLERK_SECRET_KEY?.trim() ?? "";
  if (!sk || sk === "YOUR_CLERK_SECRET_KEY") return false;
  return sk.startsWith("sk_test_") || sk.startsWith("sk_live_");
}
