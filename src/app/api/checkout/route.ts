import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isProviderEnabled } from "@/lib/payments/providers";
import { mergeCartLines } from "@/lib/payments/verification";
import { rateLimit, validate } from "@/lib/security";
import { checkoutSchema } from "@/lib/validation";
import { OutOfStockError, reserveInventory } from "@/services/inventory";
import { abandonOrder } from "@/services/payments/fulfilment";
import { createKopokopoPaymentLink, kopokopoManualInstructions, startKopokopoIncomingPayment } from "@/services/payments/kopokopo";
import { startMpesaStkPush } from "@/services/payments/mpesa";
import { createStripeCheckout } from "@/services/payments/stripe";

class CheckoutError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 20);
  if (limited) return limited;

  const { data, error } = validate(checkoutSchema, await req.json().catch(() => null));
  if (error) return NextResponse.json({ error }, { status: 400 });

  if (!isProviderEnabled(data.provider)) {
    return NextResponse.json({ error: "That payment method is not available right now." }, { status: 400 });
  }

  const user = await getSessionUser();
  const lines = mergeCartLines(data.items);

  // 1. Price from the database, reserve stock and create the order atomically.
  let order: { id: string; total: number };
  try {
    order = await db.$transaction(async (tx) => {
      const products = await tx.product.findMany({ where: { id: { in: lines.map((line) => line.productId) }, isActive: true } });
      const orderItems = lines.map((line) => {
        const product = products.find((candidate) => candidate.id === line.productId);
        if (!product) throw new CheckoutError("One or more products are no longer available.");
        return { product, quantity: line.quantity };
      });

      await reserveInventory(tx, lines);

      const subtotal = orderItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const shipping = subtotal >= 13000 ? 0 : 950;
      const tax = Math.round(subtotal * 0.16);
      const total = subtotal + shipping + tax;

      return tx.order.create({
        data: {
          userId: user?.id,
          email: data.email,
          phone: data.phone,
          subtotal,
          shipping,
          tax,
          total,
          status: "PENDING_PAYMENT",
          items: {
            create: orderItems.map(({ product, quantity }) => ({
              productId: product.id,
              name: product.name,
              sku: product.sku,
              quantity,
              price: product.price,
              total: product.price * quantity
            }))
          }
        },
        select: { id: true, total: true }
      });
    });
  } catch (err) {
    if (err instanceof OutOfStockError || err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 409 });
    console.error("[checkout] order creation failed", err);
    return NextResponse.json({ error: "We couldn't create your order. Please try again." }, { status: 500 });
  }

  // 2. Initiate payment. If the provider call fails, cancel the order and release the stock.
  try {
    return await initiatePayment(order, data);
  } catch (err) {
    console.error(`[checkout] ${data.provider} initiation failed for ${order.id}`, err);
    await abandonOrder(order.id).catch((cleanupError) => console.error("[checkout] cleanup failed", cleanupError));
    return NextResponse.json({ error: "We couldn't start the payment. Please check your details and try again." }, { status: 502 });
  }
}

type CheckoutInput = z.infer<typeof checkoutSchema>;

async function initiatePayment(order: { id: string; total: number }, data: CheckoutInput) {
  const { id: orderId, total } = order;

  if (data.provider === "MPESA") {
    const mpesa = await startMpesaStkPush({ phone: data.phone, amount: total, reference: orderId, description: "ROSAYA order" });
    const payment = await db.payment.create({
      data: { orderId, provider: "MPESA", status: "PENDING", amount: total, checkoutRequestId: mpesa.CheckoutRequestID, providerRef: mpesa.MerchantRequestID, rawPayload: mpesa }
    });
    return NextResponse.json({ orderId, paymentId: payment.id, status: "PENDING" });
  }

  if (data.provider === "KOPOKOPO") {
    const method = data.kopokopoMethod || "STK_PUSH";

    if (method === "MANUAL_TILL" || method === "MANUAL_PAYBILL") {
      const instructions = kopokopoManualInstructions(method, orderId);
      const payment = await db.payment.create({ data: { orderId, provider: "KOPOKOPO", amount: total, status: "PENDING", rawPayload: instructions } });
      return NextResponse.json({ orderId, paymentId: payment.id, instructions });
    }

    if (method === "PAYMENT_LINK") {
      const link = await createKopokopoPaymentLink({ amount: total, reference: orderId, description: `ROSAYA order ${orderId}` });
      const payment = await db.payment.create({ data: { orderId, provider: "KOPOKOPO", amount: total, status: "PENDING", providerRef: link.location, rawPayload: link } });
      return NextResponse.json({ orderId, paymentId: payment.id, paymentLink: link.location });
    }

    const incoming = await startKopokopoIncomingPayment({ phone: data.phone, email: data.email, amount: total, reference: orderId, notes: `ROSAYA order ${orderId}` });
    const payment = await db.payment.create({ data: { orderId, provider: "KOPOKOPO", amount: total, status: "PENDING", providerRef: incoming.location, rawPayload: incoming } });
    return NextResponse.json({ orderId, paymentId: payment.id, status: "PENDING" });
  }

  if (data.provider === "STRIPE") {
    const session = await createStripeCheckout({ orderId, amount: total, currency: "KES" });
    await db.payment.create({ data: { orderId, provider: "STRIPE", status: "PENDING", amount: total, providerRef: session.id } });
    return NextResponse.json({ orderId, checkoutUrl: session.url });
  }

  // Unreachable while isProviderEnabled() gates the request, but never silently fall through to a stub provider.
  throw new CheckoutError(`Unsupported provider ${data.provider}`);
}
