import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { commitInventory, releaseInventory } from "@/services/inventory";

/**
 * Idempotent payment state transitions.
 *
 * Every provider webhook funnels through here. Each transition atomically "claims" the payment
 * with a conditional update on `status = PENDING`, so provider retries / replays are no-ops and
 * inventory, delivery and receipts are only ever processed once.
 */

export type FulfilmentResult =
  | { status: "paid"; orderId: string }
  | { status: "failed"; orderId: string }
  | { status: "already_processed"; paymentStatus: string }
  | { status: "amount_mismatch"; expected: number; received: number | null }
  | { status: "not_found" };

type PaidInput = {
  paymentId: string;
  /** Amount confirmed by the provider, in the payment's currency major units (KES). */
  amountReceived: number | null;
  providerRef?: string | null;
  rawPayload: Prisma.InputJsonValue;
};

export async function markPaymentPaid({ paymentId, amountReceived, providerRef, rawPayload }: PaidInput): Promise<FulfilmentResult> {
  const result = await db.$transaction(async (tx): Promise<FulfilmentResult> => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
    if (!payment) return { status: "not_found" };
    if (payment.status !== "PENDING") return { status: "already_processed", paymentStatus: payment.status };

    if (amountReceived === null || Math.round(amountReceived) < payment.amount) {
      // Never fulfil an under-paid or unverifiable order. Keep it PENDING for manual reconciliation.
      await tx.payment.update({
        where: { id: payment.id },
        data: { rawPayload: { reconciliation: "AMOUNT_MISMATCH", expected: payment.amount, received: amountReceived, provider: rawPayload } }
      });
      return { status: "amount_mismatch", expected: payment.amount, received: amountReceived };
    }

    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: { status: "PAID", providerRef: providerRef ?? payment.providerRef, rawPayload }
    });
    if (claimed.count !== 1) return { status: "already_processed", paymentStatus: "PAID" };

    const order = payment.order;
    await tx.order.update({ where: { id: order.id }, data: { status: "PAID" } });
    await commitInventory(tx, order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })), order.id);
    await tx.delivery.upsert({
      where: { orderId: order.id },
      update: {},
      create: { orderId: order.id, status: "PROCESSING", courier: "ROSAYA Delivery", trackingNumber: `RSA-${order.id.slice(-8).toUpperCase()}` }
    });
    if (order.userId) {
      await tx.notification.create({
        data: { userId: order.userId, title: "Payment received", body: `Your ROSAYA order ${order.id} is confirmed.` }
      });
    }
    return { status: "paid", orderId: order.id };
  });

  logOutcome("paid", paymentId, result);
  return result;
}

export async function markPaymentFailed({ paymentId, rawPayload }: { paymentId: string; rawPayload: Prisma.InputJsonValue }): Promise<FulfilmentResult> {
  const result = await db.$transaction(async (tx): Promise<FulfilmentResult> => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
    if (!payment) return { status: "not_found" };

    const claimed = await tx.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "FAILED", rawPayload } });
    if (claimed.count !== 1) return { status: "already_processed", paymentStatus: payment.status };

    await cancelOrderIfUnpaid(tx, payment.order);
    return { status: "failed", orderId: payment.orderId };
  });

  logOutcome("failed", paymentId, result);
  return result;
}

/**
 * Releases stock held by orders that were never paid. Run on a schedule (see /api/cron/release-reservations).
 * Late payments for an expired order land on a CANCELLED payment and are surfaced for manual refund/reconciliation.
 */
export async function releaseExpiredReservations(ttlMinutes = Number(process.env.RESERVATION_TTL_MINUTES || 30)) {
  const cutoff = new Date(Date.now() - ttlMinutes * 60_000);
  const stale = await db.order.findMany({
    where: { status: "PENDING_PAYMENT", createdAt: { lt: cutoff } },
    select: { id: true },
    take: 200
  });

  let released = 0;
  for (const { id } of stale) {
    const done = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order || order.status !== "PENDING_PAYMENT") return false;
      await tx.payment.updateMany({ where: { orderId: id, status: "PENDING" }, data: { status: "CANCELLED" } });
      return cancelOrderIfUnpaid(tx, order);
    });
    if (done) released += 1;
  }
  return { checked: stale.length, released };
}

/** Exposed for checkout: cancels a freshly created order whose payment could not be initiated. */
export async function abandonOrder(orderId: string) {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return;
    await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
    await cancelOrderIfUnpaid(tx, order);
  });
}

async function cancelOrderIfUnpaid(
  tx: Prisma.TransactionClient,
  order: { id: string; status: string; items: Array<{ productId: string; quantity: number }> }
) {
  const cancelled = await tx.order.updateMany({ where: { id: order.id, status: "PENDING_PAYMENT" }, data: { status: "CANCELLED" } });
  if (cancelled.count !== 1) return false;
  await releaseInventory(tx, order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })), order.id);
  return true;
}

function logOutcome(action: string, paymentId: string, result: FulfilmentResult) {
  if (result.status === "amount_mismatch" || result.status === "not_found" || (result.status === "already_processed" && result.paymentStatus === "CANCELLED")) {
    console.warn(`[payments] ${action} for ${paymentId} needs review:`, JSON.stringify(result));
  }
}

