import Link from "next/link";
import { Heart, Home, LayoutDashboard, Search, ShoppingBag } from "lucide-react";

const items = [
  ["Home", "/", Home],
  ["Shop", "/shop", Search],
  ["Wishlist", "/wishlist", Heart],
  ["Cart", "/cart", ShoppingBag],
  ["Admin", "/admin", LayoutDashboard]
];

export function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-border bg-background/95 backdrop-blur-xl lg:hidden">
      {items.map(([label, href, Icon]) => (
        <Link key={href as string} href={href as string} className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted-foreground">
          <Icon className="size-5" />
          {label as string}
        </Link>
      ))}
    </nav>
  );
}
