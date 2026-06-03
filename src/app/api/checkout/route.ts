import { NextRequest, NextResponse } from "next/server";
import { PaymentProvider, PaymentStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { validate } from "@/lib/security";
import { checkoutSchema } from "@/lib/validation";
import { reserveInventory } from "@/services/inventory";
import { startMpesaStkPush } from "@/services/payments/mpesa";
import { createStripeCheckout } from "@/services/payments/stripe";
import { createPayPalOrder } from "@/services/payments/paypal";
import { createKopokopoPaymentLink, kopokopoManualInstructions, startKopokopoIncomingPayment } from "@/services/payments/kopokopo";

export async function POST(req: NextRequest) {
  const { data, error } = validate(checkoutSchema, await req.json());
  if (error) return NextResponse.json({ error }, { status: 400 });

  const user = await getSessionUser();
  const products = await db.product.findMany({
    where: { id: { in: data.items.map((item) => item.productId) }, isActive: true },
    include: { inventory: true }
  });

  const orderItems = data.items.map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) throw new Error("Product not found.");
    return { product, quantity: item.quantity };
  });

  await reserveInventory(data.items);

  const subtotal = orderItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shipping = subtotal >= 13000 ? 0 : 950;
  const tax = Math.round(subtotal * 0.16);
  const total = subtotal + shipping + tax;

  const order = await db.order.create({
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
    include: { items: true }
  });

  if (data.provider === PaymentProvider.MPESA) {
    const mpesa = await startMpesaStkPush({ phone: data.phone, amount: total, reference: order.id, description: "ROSAYA ecommerce order" });
    const payment = await db.payment.create({
      data: {
        orderId: order.id,
        provider: "MPESA",
        status: PaymentStatus.PENDING,
        amount: total,
        checkoutRequestId: mpesa.CheckoutRequestID,
        providerRef: mpesa.MerchantRequestID,
        rawPayload: mpesa
      }
    });
    return NextResponse.json({ orderId: order.id, payment });
  }

  if (data.provider === PaymentProvider.KOPOKOPO) {
    const method = data.kopokopoMethod || "STK_PUSH";

    if (method === "MANUAL_TILL" || method === "MANUAL_PAYBILL") {
      const instructions = kopokopoManualInstructions(method, order.id);
      const payment = await db.payment.create({
        data: { orderId: order.id, provider: "KOPOKOPO", amount: total, status: "PENDING", rawPayload: instructions }
      });
      return NextResponse.json({ orderId: order.id, payment, instructions });
    }

    if (method === "PAYMENT_LINK") {
      const link = await createKopokopoPaymentLink({ amount: total, reference: order.id, description: `ROSAYA order ${order.id}` });
      const payment = await db.payment.create({
        data: { orderId: order.id, provider: "KOPOKOPO", amount: total, status: "PENDING", providerRef: link.location, rawPayload: link }
      });
      return NextResponse.json({ orderId: order.id, payment, paymentLink: link.location });
    }

    const incoming = await startKopokopoIncomingPayment({
      phone: data.phone,
      email: data.email,
      amount: total,
      reference: order.id,
      notes: `ROSAYA order ${order.id}`
    });
    const payment = await db.payment.create({
      data: { orderId: order.id, provider: "KOPOKOPO", amount: total, status: "PENDING", providerRef: incoming.location, rawPayload: incoming }
    });
    return NextResponse.json({ orderId: order.id, payment, incomingPayment: incoming.location });
  }

  if (data.provider === PaymentProvider.STRIPE) {
    const session = await createStripeCheckout({ orderId: order.id, amount: total, currency: "KES" });
    await db.payment.create({ data: { orderId: order.id, provider: "STRIPE", amount: total, providerRef: session.id } });
    return NextResponse.json({ orderId: order.id, checkoutUrl: session.url });
  }

  const paypal = await createPayPalOrder({ orderId: order.id, amount: total, currency: "KES" });
  await db.payment.create({ data: { orderId: order.id, provider: "PAYPAL", amount: total, rawPayload: paypal } });
  return NextResponse.json({ orderId: order.id, paypal });
}
