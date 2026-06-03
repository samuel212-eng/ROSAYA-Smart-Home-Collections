"use client";

import { useState } from "react";
import { Heart } from "lucide-react";

export function WishlistButton({ productId }: { productId: string }) {
  const [saved, setSaved] = useState(false);

  return (
    <button
      type="button"
      className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-background/90 backdrop-blur"
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const key = "rosaya_wishlist";
        const current = JSON.parse(window.localStorage.getItem(key) || "[]") as string[];
        const next = current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId];
        window.localStorage.setItem(key, JSON.stringify(next));
        setSaved(next.includes(productId));
      }}
    >
      <Heart className={saved ? "size-4 fill-destructive text-destructive" : "size-4"} />
    </button>
  );
}
