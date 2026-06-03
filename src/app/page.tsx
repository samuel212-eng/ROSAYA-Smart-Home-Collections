import Link from "next/link";
import { ArrowRight, Bot, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/product/product-grid";
import { db } from "@/lib/db";
import { getRecommendations } from "@/services/ai";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, recommendations] = await Promise.all([
    db.product.findMany({ where: { isActive: true, isFeatured: true }, include: { inventory: true }, take: 8 }),
    getRecommendations()
  ]);

  return (
    <main>
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,180,216,0.25),transparent_32%),radial-gradient(circle_at_80%_10%,rgba(255,183,3,0.18),transparent_30%)]" />
        <div className="container-px relative mx-auto grid min-h-[720px] max-w-7xl items-center gap-12 py-16 lg:grid-cols-[1fr_0.85fr]">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 text-sm font-semibold text-muted-foreground backdrop-blur">
              <Sparkles className="size-4 text-primary" />
              Premium AI-powered smart home marketplace
            </div>
            <h1 className="text-5xl font-black tracking-tight sm:text-7xl lg:text-8xl">ROSAYA Smart Home Collections</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              Discover connected lighting, security, climate, entertainment, and automation products through a luxury-tech shopping experience built for speed, trust, and conversion.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/shop">Shop collection <ArrowRight className="size-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/search">Ask AI assistant</Link>
              </Button>
            </div>
          </div>
          <div className="glass rounded-2xl p-4">
            <div className="grid gap-4">
              {[
                ["AI Room Builder", "Personalized bundles for living room, bedroom, office, and kitchen."],
                ["Secure Checkout", "Stripe, PayPal, and M-Pesa payment architecture."],
                ["Delivery Intelligence", "Tracking, inventory signals, and low-stock alerts."]
              ].map(([title, text]) => (
                <article key={title} className="rounded-xl border border-border bg-background/75 p-5">
                  <h2 className="font-bold">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-px mx-auto grid max-w-7xl gap-4 py-8 md:grid-cols-3">
        {[
          [ShieldCheck, "Verified products", "Warranty-backed sellers and secure payments."],
          [Truck, "Fast Kenya delivery", "Flat-rate and dynamic delivery-ready checkout."],
          [Bot, "AI guidance", "Recommendations, smart support, and analytics insights."]
        ].map(([Icon, title, text]) => (
          <div key={title as string} className="rounded-xl border border-border bg-card p-5">
            <Icon className="mb-3 size-6 text-primary" />
            <h3 className="font-bold">{title as string}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{text as string}</p>
          </div>
        ))}
      </section>

      <section className="container-px mx-auto max-w-7xl py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase text-primary">{recommendations.title}</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight">Featured smart home products</h2>
          </div>
          <Button asChild variant="outline">
            <Link href="/shop">View all</Link>
          </Button>
        </div>
        <ProductGrid products={featured.length ? featured : recommendations.items} />
      </section>
    </main>
  );
}
