import "server-only";

const baseUrl = process.env.KOPOKOPO_ENV === "production" ? "https://app.kopokopo.com" : "https://sandbox.kopokopo.com";
const userAgent = process.env.KOPOKOPO_USER_AGENT || "ROSAYA/2.0 ecommerce-platform";

type PrimitiveMetadata = Record<string, string | number | boolean>;

export function normalizeKopokopoPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (/^07\d{8}$/.test(digits) || /^01\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;
  if (/^254(7|1)\d{8}$/.test(digits)) return `+${digits}`;
  if (/^\+254(7|1)\d{8}$/.test(phone)) return phone;
  throw new Error("Invalid Kenyan phone number.");
}

export async function startKopokopoIncomingPayment({
  phone,
  email,
  amount,
  reference,
  notes,
  firstName = "ROSAYA",
  lastName = "Customer"
}: {
  phone: string;
  email: string;
  amount: number;
  reference: string;
  notes: string;
  firstName?: string;
  lastName?: string;
}) {
  const response = await kopokopoFetch("/api/v2/incoming_payments", {
    method: "POST",
    body: {
      payment_channel: "M-PESA STK Push",
      till_number: required("KOPOKOPO_TILL_NUMBER"),
      subscriber: {
        first_name: firstName,
        last_name: lastName,
        phone_number: normalizeKopokopoPhone(phone),
        email
      },
      amount: { currency: "KES", value: amount },
      metadata: { reference, notes },
      _links: { callback_url: required("KOPOKOPO_CALLBACK_URL") }
    }
  });

  return { location: response.location, payload: response.body };
}

export async function createKopokopoPaymentLink({
  amount,
  reference,
  description
}: {
  amount: number;
  reference: string;
  description: string;
}) {
  const response = await kopokopoFetch("/api/v2/payment_links", {
    method: "POST",
    body: {
      amount: { currency: "KES", value: amount },
      description,
      metadata: { reference },
      _links: { callback_url: required("KOPOKOPO_CALLBACK_URL") }
    }
  });

  return { location: response.location, payload: response.body };
}

export async function createKopokopoWebhookSubscription({
  eventType,
  url,
  scope,
  scopeReference
}: {
  eventType: "buygoods_transaction_received" | "b2b_transaction_received" | "buygoods_transaction_reversed" | "b2b_transaction_reversed" | "settlement_transfer_completed";
  url: string;
  scope: "till" | "company";
  scopeReference?: string;
}) {
  return kopokopoFetch("/api/v2/webhook_subscriptions", {
    method: "POST",
    body: {
      event_type: eventType,
      url,
      scope,
      scope_reference: scopeReference,
      enable_daraja_payload: false
    }
  });
}

export async function sendKopokopoMoney({
  amount,
  currency = "KES",
  sourceIdentifier,
  destination,
  metadata
}: {
  amount?: number;
  currency?: string;
  sourceIdentifier?: string;
  destination: Record<string, unknown>;
  metadata?: PrimitiveMetadata;
}) {
  const body: Record<string, unknown> = {
    currency,
    source_identifier: sourceIdentifier,
    metadata,
    _links: { callback_url: required("KOPOKOPO_SEND_MONEY_CALLBACK_URL") }
  };

  if (amount) body.amount = { currency, value: amount };
  body.destinations = [destination];

  const response = await kopokopoFetch("/api/v2/send_money", { method: "POST", body });
  return { location: response.location, payload: response.body };
}

export function kopokopoManualInstructions(method: "MANUAL_TILL" | "MANUAL_PAYBILL", reference: string) {
  if (method === "MANUAL_TILL") {
    return {
      method,
      tillNumber: required("KOPOKOPO_TILL_NUMBER"),
      reference,
      instructions: "Go to M-PESA, Lipa na M-PESA, Buy Goods and Services, enter the till number, amount, and complete payment."
    };
  }

  return {
    method,
    paybillNumber: required("KOPOKOPO_PAYBILL_NUMBER"),
    accountNumber: reference,
    instructions: "Go to M-PESA, Lipa na M-PESA, Pay Bill, enter the business number, account number, amount, and complete payment."
  };
}

async function getKopokopoToken() {
  const body = new URLSearchParams({
    client_id: required("KOPOKOPO_CLIENT_ID"),
    client_secret: required("KOPOKOPO_CLIENT_SECRET"),
    grant_type: "client_credentials"
  });

  const response = await fetch(`${baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": userAgent },
    body
  });
  const result = await response.json();
  if (!response.ok || !result.access_token) throw new Error("Could not get Kopo Kopo access token.");
  return result.access_token as string;
}

async function kopokopoFetch(path: string, options: { method: "POST" | "GET"; body?: unknown }) {
  const token = await getKopokopoToken();
  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "User-Agent": userAgent
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  const location = response.headers.get("Location") || response.headers.get("location") || undefined;
  if (!response.ok) throw new Error(body.error_message || body.message || "Kopo Kopo request failed.");
  return { body, location };
}

function required(key: string) {
  const value = process.env[key];
  if (!value) throw new Error(`${key} is required.`);
  return value;
}
