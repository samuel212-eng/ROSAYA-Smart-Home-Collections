import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export async function trackEvent(type: string, metadata?: Record<string, unknown>, userId?: string, path?: string) {
  await db.analyticsEvent.create({ data: { type, metadata: metadata as Prisma.InputJsonValue | undefined, userId, path } });
}

export async function adminOverview() {
  const [orders, users, products, paidPayments] = await Promise.all([
    db.order.count(),
    db.user.count(),
    db.product.count(),
    db.payment.findMany({ where: { status: "PAID" }, select: { amount: true } })
  ]);

  return {
    orders,
    users,
    products,
    revenue: paidPayments.reduce((sum, payment) => sum + payment.amount, 0)
  };
}
