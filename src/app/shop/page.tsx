import { ProductGrid } from "@/components/product/product-grid";
import { db } from "@/lib/db";
import { searchProducts } from "@/services/search";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === "string") query.set(key, value);
  });
  const [result, categories] = await Promise.all([searchProducts(query), db.category.findMany()]);

  return (
    <main className="container-px mx-auto grid max-w-7xl gap-8 py-10 lg:grid-cols-[280px_1fr]">
      <aside className="h-fit rounded-xl border border-border bg-card p-5 lg:sticky lg:top-28">
        <p className="text-sm font-bold uppercase text-primary">Filters</p>
        <h1 className="mt-2 text-2xl font-black">Shop smart devices</h1>
        <div className="mt-5 grid gap-2">
          <Button asChild variant="outline"><a href="/shop">All products</a></Button>
          {categories.map((category) => (
            <Button key={category.id} asChild variant="ghost"><a href={`/shop?category=${category.slug}`}>{category.name}</a></Button>
          ))}
        </div>
      </aside>
      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{result.total} products</p>
            <h2 className="text-3xl font-black">Marketplace</h2>
          </div>
        </div>
        <ProductGrid products={result.items} />
      </section>
    </main>
  );
}
