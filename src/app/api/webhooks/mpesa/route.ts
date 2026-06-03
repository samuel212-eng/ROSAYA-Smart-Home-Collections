import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { commitInventory } from "@/services/inventory";
import { queueReceipt } from "@/services/notifications";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const callback = body?.Body?.stkCallback;
  const checkoutRequestId = callback?.CheckoutRequestID;
  const resultCode = Number(callback?.ResultCode);

  if (checkoutRequestId) {
    const payment = await db.payment.findFirst({ where: { checkoutRequestId }, include: { order: { include: { items: true } } } });
    if (payment) {
      await db.payment.update({
        where: { id: payment.id },
        data: { status: resultCode === 0 ? "PAID" : "FAILED", rawPayload: callback }
      });

      if (resultCode === 0) {
        await db.order.update({ where: { id: payment.orderId }, data: { status: "PAID" } });
        await commitInventory(payment.order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })), payment.orderId);
        await db.delivery.create({ data: { orderId: payment.orderId, status: "PROCESSING", courier: "ROSAYA Delivery", trackingNumber: `RSA-${payment.orderId.slice(-8).toUpperCase()}` } });
        if (payment.order.userId) await queueReceipt({ userId: payment.order.userId, title: "Payment received", body: `Your ROSAYA order ${payment.orderId} is confirmed.` });
      }
    }
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
