import Image from "next/image";
import { notFound } from "next/navigation";
import { Star, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.product.findUnique({
    where: { slug },
    include: { inventory: true, category: true, brand: true, reviews: { include: { user: true } } }
  });
  if (!product) notFound();
  const image = product.images[0] || "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80";
  const cartProduct = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    currency: product.currency,
    image,
    stock: product.inventory?.stock ?? 0
  };

  return (
    <main className="container-px mx-auto grid max-w-7xl gap-10 py-10 lg:grid-cols-[1fr_0.8fr]">
      <section className="grid gap-4">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
          <Image src={image} alt={product.name} fill className="object-cover" priority />
        </div>
      </section>
      <section className="lg:sticky lg:top-28 lg:h-fit">
        <p className="font-bold uppercase text-primary">{product.category.name}</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight">{product.name}</h1>
        <div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1 text-amber-500"><Star className="size-4 fill-current" /> {product.rating.toFixed(1)}</span>
          <span>{product.reviewCount} reviews</span>
          <span>{product.inventory?.stock ?? 0} in stock</span>
        </div>
        <div className="mt-6 flex items-end gap-3">
          <strong className="text-3xl">{formatMoney(product.price, product.currency)}</strong>
          {product.compareAtPrice ? <span className="text-muted-foreground line-through">{formatMoney(product.compareAtPrice, product.currency)}</span> : null}
        </div>
        <p className="mt-6 leading-8 text-muted-foreground">{product.description}</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <AddToCartButton product={cartProduct} size="lg" />
          <Button size="lg" variant="outline">Save to wishlist</Button>
        </div>
        <div className="mt-6 rounded-xl border border-border bg-card p-5">
          <Truck className="mb-2 size-5 text-primary" />
          <h2 className="font-bold">Delivery and setup</h2>
          <p className="mt-1 text-sm text-muted-foreground">Fast Kenya delivery with tracking, installation guidance, and ROSAYA support.</p>
        </div>
      </section>
    </main>
  );
}
