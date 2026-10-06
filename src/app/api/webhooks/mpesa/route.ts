import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseMpesaCallback, safeEqual } from "@/lib/payments/verification";
import { markPaymentFailed, markPaymentPaid } from "@/services/payments/fulfilment";
import { queryStkPushStatus } from "@/services/payments/mpesa";

/**
 * Safaricom Daraja STK Push callback.
 *
 * Daraja callbacks are NOT signed, so the body is treated only as a hint:
 *  1. Optional shared secret in the callback URL (`?token=` must match MPESA_CALLBACK_SECRET).
 *  2. The CheckoutRequestID must belong to a payment we created.
 *  3. The real outcome is fetched from Safaricom's STK Query API — the body's ResultCode is never trusted.
 *  4. Fulfilment is idempotent, so Safaricom retries are harmless.
 */
const ACK = { ResultCode: 0, ResultDesc: "Accepted" };

export async function POST(req: NextRequest) {
  const secret = process.env.MPESA_CALLBACK_SECRET;
  if (secret && !safeEqual(req.nextUrl.searchParams.get("token") ?? "", secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const callback = parseMpesaCallback(body);
  if (!callback) return NextResponse.json({ error: "Malformed callback" }, { status: 400 });

  const payment = await db.payment.findFirst({ where: { checkoutRequestId: callback.checkoutRequestId, provider: "MPESA" } });
  // Unknown or already-settled payments are acknowledged so Safaricom stops retrying, but nothing changes.
  if (!payment || payment.status !== "PENDING") return NextResponse.json(ACK);

  let verified;
  try {
    verified = await queryStkPushStatus(callback.checkoutRequestId);
  } catch (error) {
    console.error("[mpesa] STK query failed", error);
    // Non-2xx makes Safaricom retry later; state is unchanged.
    return NextResponse.json({ error: "Verification unavailable" }, { status: 503 });
  }

  const rawPayload = JSON.parse(JSON.stringify({ callback: body, verification: verified.raw }));

  if (verified.outcome === "PAID") {
    // The STK amount is fixed by us when initiating the push, so a confirmed success means the full amount was paid.
    // If the callback reports an amount, it must still cover the order.
    const amountReceived = callback.amount ?? payment.amount;
    await markPaymentPaid({ paymentId: payment.id, amountReceived, providerRef: callback.receiptNumber, rawPayload });
  } else if (verified.outcome === "FAILED") {
    await markPaymentFailed({ paymentId: payment.id, rawPayload });
  }

  return NextResponse.json(ACK);
}
