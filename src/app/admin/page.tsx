import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminOverview } from "@/services/analytics";
import { getAnalyticsInsights } from "@/services/ai";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireRole([UserRole.ADMIN, UserRole.MODERATOR]);
  if (!admin) redirect("/login");
  const [overview, insights, products, orders] = await Promise.all([
    adminOverview(),
    getAnalyticsInsights(),
    db.product.findMany({ include: { inventory: true }, take: 8 }),
    db.order.findMany({ include: { delivery: true }, orderBy: { createdAt: "desc" }, take: 8 })
  ]);

  return (
    <main className="container-px mx-auto max-w-7xl py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-bold uppercase text-primary">Admin dashboard</p>
          <h1 className="text-4xl font-black">Operations command center</h1>
        </div>
      </div>
      <section className="mt-8 grid gap-4 md:grid-cols-4">
        {[
          ["Revenue", formatMoney(overview.revenue)],
          ["Orders", overview.orders],
          ["Users", overview.users],
          ["Products", overview.products]
        ].map(([label, value]) => (
          <article key={label} className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <strong className="mt-2 block text-2xl">{value}</strong>
          </article>
        ))}
      </section>
      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-black">AI insights</h2>
          <ul className="mt-4 grid gap-3 text-muted-foreground">
            {insights.map((insight) => <li key={insight}>{insight}</li>)}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-black">Inventory</h2>
          <div className="mt-4 grid gap-2">
            {products.map((product) => (
              <div key={product.id} className="flex justify-between gap-4 text-sm">
                <span>{product.name}</span>
                <strong>{product.inventory?.stock ?? 0} left</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mt-8 rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-black">Recent orders</h2>
        <div className="mt-4 grid gap-2">
          {orders.map((order) => (
            <div key={order.id} className="grid gap-2 rounded-lg border border-border p-3 md:grid-cols-4">
              <strong>{order.id}</strong>
              <span>{formatMoney(order.total, order.currency)}</span>
              <span>{order.status}</span>
              <span>{order.delivery?.status || "Delivery pending"}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
