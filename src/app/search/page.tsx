import { Bot } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { searchProducts } from "@/services/search";

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  const result = await searchProducts(query);

  return (
    <main className="container-px mx-auto max-w-7xl py-10">
      <section className="glass rounded-2xl p-6">
        <Bot className="mb-3 size-8 text-primary" />
        <h1 className="text-3xl font-black">Smart search and AI assistant</h1>
        <p className="mt-2 text-muted-foreground">Search products, ask for compatible bundles, or describe the room you want to automate.</p>
        <form className="mt-6 flex gap-3">
          <Input name="q" placeholder="Try: secure my apartment door and living room" defaultValue={params.q} />
          <Button>Search</Button>
        </form>
      </section>
      <section className="mt-10">
        <ProductGrid products={result.items} />
      </section>
    </main>
  );
}
