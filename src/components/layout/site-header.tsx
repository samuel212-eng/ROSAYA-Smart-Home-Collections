import Link from "next/link";
import { Search, ShieldCheck, ShoppingBag, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const nav = [
  ["Shop", "/shop"],
  ["Categories", "/categories"],
  ["AI Picks", "/search"],
  ["About", "/about"],
  ["Admin", "/admin"]
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-2xl">
      <div className="container-px mx-auto grid h-20 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-5">
        <Link href="/" className="flex items-center gap-3 font-black tracking-tight">
          <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">R</span>
          <span className="hidden sm:block">ROSAYA Smart Home Collections</span>
        </Link>
        <form action="/search" className="hidden min-w-0 items-center gap-2 rounded-xl border border-border bg-card p-1 md:flex">
          <Search className="ml-3 size-4 text-muted-foreground" />
          <Input name="q" className="border-0 bg-transparent focus:ring-0" placeholder="Search smart cameras, lights, hubs..." />
          <Button size="sm">Search</Button>
        </form>
        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-1 xl:flex">
            {nav.map(([label, href]) => (
              <Button key={href} asChild variant="ghost" size="sm">
                <Link href={href}>{label}</Link>
              </Button>
            ))}
          </nav>
          <Button asChild variant="outline" size="icon" aria-label="Account">
            <Link href="/login"><User className="size-4" /></Link>
          </Button>
          <Button asChild size="icon" aria-label="Cart">
            <Link href="/cart"><ShoppingBag className="size-4" /></Link>
          </Button>
        </div>
      </div>
      <div className="hidden border-t border-border/60 bg-muted/40 py-2 text-xs text-muted-foreground md:block">
        <div className="container-px mx-auto flex max-w-7xl items-center justify-center gap-6">
          <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /> Secure checkout</span>
          <span>Fast Kenya delivery</span>
          <span>AI-powered smart home recommendations</span>
        </div>
      </div>
    </header>
  );
}
