import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = await db.category.findMany({ include: { _count: { select: { products: true } } } });
  return (
    <main className="container-px mx-auto max-w-7xl py-10">
      <h1 className="text-4xl font-black">Categories</h1>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link key={category.id} href={`/shop?category=${category.slug}`} className="rounded-xl border border-border bg-card p-6 hover:shadow-premium">
            <h2 className="text-xl font-bold">{category.name}</h2>
            <p className="mt-2 text-muted-foreground">{category.description}</p>
            <p className="mt-4 text-sm font-bold text-primary">{category._count.products} products</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
