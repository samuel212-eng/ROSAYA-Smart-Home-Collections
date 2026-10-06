import "server-only";

const baseUrl = process.env.MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";

export function normalizeMpesaPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (/^07\d{8}$/.test(digits) || /^01\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  throw new Error("Invalid Safaricom phone number.");
}

export async function startMpesaStkPush({
  phone,
  amount,
  reference,
  description
}: {
  phone: string;
  amount: number;
  reference: string;
  description: string;
}) {
  const token = await getToken();
  const timestamp = mpesaTimestamp();
  const shortcode = required("MPESA_BUSINESS_SHORT_CODE");
  const password = Buffer.from(`${shortcode}${required("MPESA_PASS_KEY")}${timestamp}`).toString("base64");

  const payload = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: normalizeMpesaPhone(phone),
    PartyB: shortcode,
    PhoneNumber: normalizeMpesaPhone(phone),
    CallBackURL: required("MPESA_CALLBACK_URL"),
    AccountReference: reference,
    TransactionDesc: description
  };

  const response = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  if (!response.ok || result.ResponseCode !== "0") throw new Error(result.errorMessage || "M-Pesa STK push failed.");
  return result as { MerchantRequestID: string; CheckoutRequestID: string; ResponseCode: string };
}

export type StkQueryOutcome = "PAID" | "FAILED" | "PENDING";

/**
 * Daraja callbacks are unsigned, so their body cannot be trusted on its own.
 * This asks Safaricom directly for the authoritative result of an STK Push.
 * Returns PENDING when the transaction is still processing or the query itself failed.
 */
export async function queryStkPushStatus(checkoutRequestId: string): Promise<{ outcome: StkQueryOutcome; raw: Record<string, unknown> }> {
  const token = await getToken();
  const timestamp = mpesaTimestamp();
  const shortcode = required("MPESA_BUSINESS_SHORT_CODE");
  const password = Buffer.from(`${shortcode}${required("MPESA_PASS_KEY")}${timestamp}`).toString("base64");

  const response = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: shortcode, Password: password, Timestamp: timestamp, CheckoutRequestID: checkoutRequestId })
  });
  const raw = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (!response.ok || raw.ResponseCode !== "0" || raw.ResultCode === undefined) return { outcome: "PENDING", raw };
  return { outcome: String(raw.ResultCode) === "0" ? "PAID" : "FAILED", raw };
}

async function getToken() {
  const credentials = Buffer.from(`${required("MPESA_CONSUMER_KEY")}:${required("MPESA_CONSUMER_SECRET")}`).toString("base64");
  const response = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` }
  });
  const result = await response.json();
  if (!response.ok || !result.access_token) throw new Error("Could not get M-Pesa token.");
  return result.access_token as string;
}

function required(key: string) {
  const value = process.env[key];
  if (!value) throw new Error(`${key} is required.`);
  return value;
}

function mpesaTimestamp() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0")
  ].join("");
}
