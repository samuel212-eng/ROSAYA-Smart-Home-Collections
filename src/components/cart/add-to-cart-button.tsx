"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addToCart, type CartProduct } from "@/lib/cart";

export function AddToCartButton({
  product,
  size = "icon",
  label = "Add to cart"
}: {
  product: CartProduct;
  size?: "icon" | "default" | "lg";
  label?: string;
}) {
  const [added, setAdded] = useState(false);
  const disabled = typeof product.stock === "number" && product.stock <= 0;

  return (
    <Button
      type="button"
      size={size}
      disabled={disabled}
      aria-label={label}
      onClick={() => {
        addToCart(product);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1400);
      }}
    >
      {added ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}
      {size !== "icon" ? (disabled ? "Out of stock" : added ? "Added" : label) : null}
    </Button>
  );
}
