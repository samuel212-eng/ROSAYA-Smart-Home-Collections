import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const orders = await db.order.findMany({ where: { userId: user.id }, include: { delivery: true }, orderBy: { createdAt: "desc" } });

  return (
    <main className="container-px mx-auto max-w-7xl py-10">
      <h1 className="text-4xl font-black">Your dashboard</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-bold">{user.name}</h2>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          <div className="mt-5 grid gap-2 text-sm font-semibold text-muted-foreground">
            <span>Profile settings</span>
            <span>Saved addresses</span>
            <span>Wishlist</span>
            <span>Notifications</span>
            <span>Security settings</span>
          </div>
        </aside>
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-2xl font-black">Order history</h2>
          <div className="mt-5 grid gap-3">
            {orders.map((order) => (
              <article key={order.id} className="grid gap-2 rounded-lg border border-border p-4 md:grid-cols-4">
                <strong>{order.id}</strong>
                <span>{formatMoney(order.total, order.currency)}</span>
                <span>{order.status}</span>
                <span>{order.delivery?.trackingNumber || "Tracking pending"}</span>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
