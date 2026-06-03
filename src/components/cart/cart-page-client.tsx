"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cartSubtotal, readCart, updateCartQuantity, type CartItem } from "@/lib/cart";
import { formatMoney } from "@/lib/money";

export function CartPageClient() {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const refresh = () => setItems(readCart());
    refresh();
    window.addEventListener("rosaya-cart-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("rosaya-cart-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const subtotal = useMemo(() => cartSubtotal(items), [items]);
  const shipping = subtotal > 0 && subtotal < 13000 ? 950 : 0;
  const tax = Math.round(subtotal * 0.16);
  const total = subtotal + shipping + tax;

  return (
    <main className="container-px mx-auto grid max-w-7xl gap-8 py-10 lg:grid-cols-[1fr_380px]">
      <section className="rounded-xl border border-border bg-card p-6">
        <h1 className="text-3xl font-black">Shopping cart</h1>
        {items.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-muted-foreground">Your cart is empty.</p>
            <Button asChild className="mt-4">
              <Link href="/shop">Start shopping</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-4">
            {items.map((item) => (
              <article key={item.id} className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-[90px_1fr_auto]">
                <img src={item.image} alt={item.name} className="size-[90px] rounded-lg object-cover" />
                <div>
                  <Link href={`/product/${item.slug}`} className="font-bold hover:text-primary">{item.name}</Link>
                  <p className="mt-1 text-sm text-muted-foreground">{formatMoney(item.price, item.currency)}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Button type="button" variant="outline" size="icon" onClick={() => updateCartQuantity(item.id, item.quantity - 1)}><Minus className="size-4" /></Button>
                    <span className="min-w-8 text-center font-bold">{item.quantity}</span>
                    <Button type="button" variant="outline" size="icon" onClick={() => updateCartQuantity(item.id, item.quantity + 1)}><Plus className="size-4" /></Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => updateCartQuantity(item.id, 0)} aria-label="Remove item"><Trash2 className="size-4" /></Button>
                  </div>
                </div>
                <strong>{formatMoney(item.price * item.quantity, item.currency)}</strong>
              </article>
            ))}
          </div>
        )}
      </section>
      <aside className="h-fit rounded-xl border border-border bg-card p-6 lg:sticky lg:top-28">
        <h2 className="font-bold">Order summary</h2>
        <div className="mt-5 grid gap-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
          <div className="flex justify-between"><span>Shipping</span><strong>{shipping ? formatMoney(shipping) : "Free"}</strong></div>
          <div className="flex justify-between"><span>VAT estimate</span><strong>{formatMoney(tax)}</strong></div>
          <div className="flex justify-between border-t border-border pt-3 text-base"><span>Total</span><strong>{formatMoney(total)}</strong></div>
        </div>
        <Button asChild className="mt-5 w-full" disabled={items.length === 0}>
          <Link href="/checkout">Continue to checkout</Link>
        </Button>
      </aside>
    </main>
  );
}
