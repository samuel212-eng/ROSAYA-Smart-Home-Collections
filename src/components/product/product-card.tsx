import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { Product, Inventory } from "@prisma/client";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { WishlistButton } from "@/components/cart/wishlist-button";

type ProductWithInventory = Product & { inventory?: Inventory | null };

export function ProductCard({ product }: { product: ProductWithInventory }) {
  const image = product.images[0] || "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80";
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
    <Card className="group overflow-hidden">
      <Link href={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-muted">
        <Image src={image} alt={product.name} fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(max-width: 768px) 100vw, 25vw" />
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-primary backdrop-blur">
          {product.inventory?.stock ? `${product.inventory.stock} left` : "Limited"}
        </span>
        <WishlistButton productId={product.id} />
      </Link>
      <CardContent className="grid gap-3">
        <div className="flex items-center gap-1 text-sm text-amber-500">
          <Star className="size-4 fill-current" />
          <span className="font-semibold">{product.rating.toFixed(1)}</span>
          <span className="text-muted-foreground">({product.reviewCount})</span>
        </div>
        <Link href={`/product/${product.slug}`} className="font-bold leading-tight hover:text-primary">
          {product.name}
        </Link>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <div className="flex items-center justify-between gap-3">
          <div>
            <strong>{formatMoney(product.price, product.currency)}</strong>
            {product.compareAtPrice ? <span className="ml-2 text-sm text-muted-foreground line-through">{formatMoney(product.compareAtPrice, product.currency)}</span> : null}
          </div>
          <AddToCartButton product={cartProduct} />
        </div>
      </CardContent>
    </Card>
  );
}
