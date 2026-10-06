import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Pure payment-verification helpers.
 *
 * Kept free of `server-only`, database, and network access so they can be unit tested.
 * Every webhook handler must run its payload through these checks before fulfilling an order.
 */

export type CartLine = { productId: string; quantity: number };

/** Collapses duplicate product lines so per-product stock checks cannot be bypassed. */
export function mergeCartLines(items: CartLine[]): CartLine[] {
  const merged = new Map<string, number>();
  for (const item of items) {
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  }
  return Array.from(merged, ([productId, quantity]) => ({ productId, quantity }));
}

/** Constant-time string comparison that tolerates different lengths. */
export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Kopo Kopo signs every webhook/callback with `X-KopoKopo-Signature`:
 * a hex HMAC-SHA256 of the raw request body, keyed with the account API key.
 */
export function verifyKopokopoSignature(rawBody: string, signature: string | null, apiKey: string | undefined) {
  if (!signature || !apiKey) return false;
  const expected = createHmac("sha256", apiKey).update(rawBody, "utf8").digest("hex");
  return safeEqual(expected, signature.trim().toLowerCase());
}

export type ParsedMpesaCallback = {
  checkoutRequestId: string;
  resultCode: number;
  amount: number | null;
  receiptNumber: string | null;
};

/** Extracts the fields we need from a Daraja STK Push callback body. Returns null if malformed. */
export function parseMpesaCallback(body: unknown): ParsedMpesaCallback | null {
  const callback = (body as { Body?: { stkCallback?: Record<string, unknown> } })?.Body?.stkCallback;
  if (!callback || typeof callback.CheckoutRequestID !== "string") return null;

  const resultCode = Number(callback.ResultCode);
  if (!Number.isFinite(resultCode)) return null;

  const items = ((callback.CallbackMetadata as { Item?: Array<{ Name: string; Value?: unknown }> })?.Item ?? []);
  const lookup = (name: string) => items.find((item) => item.Name === name)?.Value;
  const amount = Number(lookup("Amount"));
  const receipt = lookup("MpesaReceiptNumber");

  return {
    checkoutRequestId: callback.CheckoutRequestID,
    resultCode,
    amount: Number.isFinite(amount) && lookup("Amount") !== undefined ? amount : null,
    receiptNumber: typeof receipt === "string" ? receipt : null
  };
}

export type KopokopoOutcome = "PAID" | "FAILED" | "PENDING";

export type ParsedKopokopoCallback = {
  reference: string | null;
  outcome: KopokopoOutcome;
  amount: number | null;
  currency: string | null;
  providerRef: string | null;
};

/**
 * Parses Kopo Kopo incoming-payment / payment-link result callbacks.
 * Only an explicit success status ("Success" / "Received") is treated as PAID.
 */
export function parseKopokopoCallback(body: unknown): ParsedKopokopoCallback {
  const root = body as Record<string, any>;
  const data = root?.data ?? root;
  const attributes = data?.attributes ?? {};
  const resource = attributes?.event?.resource ?? root?.event?.resource ?? {};

  const reference =
    attributes?.metadata?.reference ??
    data?.metadata?.reference ??
    root?.metadata?.reference ??
    resource?.metadata?.reference ??
    null;

  const statuses = [attributes?.status, resource?.status].filter((value): value is string => typeof value === "string").map((value) => value.toLowerCase());
  let outcome: KopokopoOutcome = "PENDING";
  if (statuses.some((status) => status === "failed" || status === "reversed" || status === "cancelled")) outcome = "FAILED";
  else if (statuses.some((status) => status === "success" || status === "received" || status === "paid")) outcome = "PAID";

  const amount = Number(resource?.amount ?? attributes?.amount?.value);
  const currency = resource?.currency ?? attributes?.amount?.currency ?? null;

  return {
    reference: typeof reference === "string" ? reference : null,
    outcome,
    amount: Number.isFinite(amount) ? amount : null,
    currency: typeof currency === "string" ? currency : null,
    providerRef: typeof (resource?.reference ?? data?.id) === "string" ? (resource?.reference ?? data?.id) : null
  };
}

/** True when the amount reported by the provider covers the expected order total. */
export function amountCovers(expected: number, received: number | null) {
  return received !== null && Number.isFinite(received) && Math.round(received) >= expected;
}

/**
 * Stripe treats KES as a two-decimal currency, so whole-shilling amounts must be multiplied by 100.
 * See https://docs.stripe.com/currencies#zero-decimal
 */
const STRIPE_ZERO_DECIMAL = new Set(["bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"]);

export function toStripeMinorUnits(amount: number, currency: string) {
  return STRIPE_ZERO_DECIMAL.has(currency.toLowerCase()) ? Math.round(amount) : Math.round(amount * 100);
}

