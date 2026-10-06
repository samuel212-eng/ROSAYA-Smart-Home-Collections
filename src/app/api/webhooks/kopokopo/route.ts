import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseKopokopoCallback, verifyKopokopoSignature } from "@/lib/payments/verification";
import { markPaymentFailed, markPaymentPaid } from "@/services/payments/fulfilment";

/**
 * Kopo Kopo incoming-payment / payment-link callback.
 *
 *  1. Rejects any request whose X-KopoKopo-Signature (HMAC-SHA256 of the raw body, keyed with
 *     KOPOKOPO_API_KEY) does not match.
 *  2. Only an explicit success status marks the order paid; failures release the reservation.
 *  3. The amount and currency reported by Kopo Kopo must cover the order total.
 *  4. Fulfilment is idempotent, so retries are harmless.
 */
export async function POST(req: NextRequest) {
  const apiKey = process.env.KOPOKOPO_API_KEY;
  if (!apiKey) {
    console.error("[kopokopo] KOPOKOPO_API_KEY is not set; refusing unverifiable webhook.");
    return NextResponse.json({ error: "Webhook verification not configured" }, { status: 503 });
  }

  const rawBody = await req.text();
  if (!verifyKopokopoSignature(rawBody, req.headers.get("x-kopokopo-signature"), apiKey)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed body" }, { status: 400 });
  }

  const parsed = parseKopokopoCallback(body);
  // Send-money results and till/paybill notifications without an order reference need no order changes.
  if (!parsed.reference) return NextResponse.json({ received: true });

  const payment = await db.payment.findFirst({
    where: { orderId: parsed.reference, provider: "KOPOKOPO", status: "PENDING" },
    orderBy: { createdAt: "desc" }
  });
  if (!payment) return NextResponse.json({ received: true });

  const rawPayload = JSON.parse(rawBody);

  if (parsed.outcome === "PAID") {
    const currencyOk = !parsed.currency || parsed.currency.toUpperCase() === payment.currency.toUpperCase();
    await markPaymentPaid({
      paymentId: payment.id,
      amountReceived: currencyOk ? parsed.amount : null,
      providerRef: parsed.providerRef,
      rawPayload
    });
  } else if (parsed.outcome === "FAILED") {
    await markPaymentFailed({ paymentId: payment.id, rawPayload });
  }

  return NextResponse.json({ received: true });
}
