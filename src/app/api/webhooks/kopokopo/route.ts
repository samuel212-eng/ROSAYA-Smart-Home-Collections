import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { commitInventory } from "@/services/inventory";
import { queueReceipt } from "@/services/notifications";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const reference = body?.metadata?.reference || body?.data?.metadata?.reference || body?.event?.resource?.metadata?.reference;
  const providerRef = body?.id || body?.data?.id || body?.resource?.id;

  if (reference) {
    const order = await db.order.findUnique({ where: { id: reference }, include: { items: true, payments: true } });
    const payment = order?.payments.find((item) => item.provider === "KOPOKOPO" && item.status === "PENDING");

    if (order && payment) {
      await db.payment.update({
        where: { id: payment.id },
        data: { status: "PAID", providerRef: providerRef || payment.providerRef, rawPayload: body }
      });
      await db.order.update({ where: { id: order.id }, data: { status: "PAID" } });
      await commitInventory(order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })), order.id);
      await db.delivery.upsert({
        where: { orderId: order.id },
        update: { status: "PROCESSING" },
        create: { orderId: order.id, status: "PROCESSING", courier: "ROSAYA Delivery", trackingNumber: `RSA-${order.id.slice(-8).toUpperCase()}` }
      });
      if (order.userId) await queueReceipt({ userId: order.userId, title: "Kopo Kopo payment received", body: `Your ROSAYA order ${order.id} is confirmed.` });
    }
  }

  return NextResponse.json({ received: true });
}
