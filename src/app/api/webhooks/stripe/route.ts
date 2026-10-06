import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { toStripeMinorUnits } from "@/lib/payments/verification";
import { markPaymentFailed, markPaymentPaid } from "@/services/payments/fulfilment";
import { stripe } from "@/services/payments/stripe";

/**
 * Stripe Checkout webhook. Signature verified with STRIPE_WEBHOOK_SECRET, then:
 *  - checkout.session.completed / async_payment_succeeded (payment_status = paid) -> mark paid
 *  - checkout.session.expired / async_payment_failed -> mark failed and release stock
 */
export async function POST(req: NextRequest) {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!event.type.startsWith("checkout.session.")) return NextResponse.json({ received: true });

  const session = event.data.object as Stripe.Checkout.Session;
  const payment = await db.payment.findFirst({ where: { provider: "STRIPE", providerRef: session.id } });
  if (!payment) return NextResponse.json({ received: true });

  const rawPayload = JSON.parse(JSON.stringify({ eventId: event.id, type: event.type, session }));

  if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && session.payment_status === "paid") {
    const currencyOk = (session.currency ?? "").toLowerCase() === payment.currency.toLowerCase();
    const expectedMinor = toStripeMinorUnits(payment.amount, payment.currency);
    // Convert back to major units for the shared amount check.
    const amountReceived = currencyOk && session.amount_total !== null ? (session.amount_total / expectedMinor) * payment.amount : null;
    await markPaymentPaid({ paymentId: payment.id, amountReceived, providerRef: session.id, rawPayload });
  } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    await markPaymentFailed({ paymentId: payment.id, rawPayload });
  }

  return NextResponse.json({ received: true });
}
