"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cartSubtotal, clearCart, readCart, type CartItem } from "@/lib/cart";
import { formatMoney } from "@/lib/money";

type Provider = "MPESA" | "KOPOKOPO" | "STRIPE" | "PAYPAL";
type KopoMethod = "STK_PUSH" | "PAYMENT_LINK" | "MANUAL_TILL" | "MANUAL_PAYBILL";

export function CheckoutForm() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [provider, setProvider] = useState<Provider>("MPESA");
  const [availableProviders, setAvailableProviders] = useState<Provider[] | null>(null);
  const [kopokopoMethod, setKopokopoMethod] = useState<KopoMethod>("STK_PUSH");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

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

  useEffect(() => {
    fetch("/api/checkout/providers")
      .then((response) => response.json())
      .then((data: { providers?: Provider[] }) => {
        const providers = data.providers ?? [];
        setAvailableProviders(providers);
        if (providers.length) setProvider((current) => (providers.includes(current) ? current : providers[0]));
      })
      .catch(() => setAvailableProviders([]));
  }, []);

  const subtotal = useMemo(() => cartSubtotal(items), [items]);
  const shipping = subtotal > 0 && subtotal < 13000 ? 950 : 0;
  const tax = Math.round(subtotal * 0.16);
  const total = subtotal + shipping + tax;

  async function submitCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setResult(null);

    if (items.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    setLoading(true);
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        phone,
        provider,
        kopokopoMethod: provider === "KOPOKOPO" ? kopokopoMethod : undefined,
        address: {
          fullName: email.split("@")[0] || "ROSAYA Customer",
          phone,
          line1: address,
          city: "Nairobi",
          country: "KE"
        },
        items: items.map((item) => ({ productId: item.id, quantity: item.quantity }))
      })
    });
    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setMessage(typeof data.error === "string" ? data.error : "Checkout failed. Confirm payment credentials and product stock.");
      return;
    }

    setResult(data);
    if (data.checkoutUrl) window.location.href = data.checkoutUrl;
    if (!data.instructions && !data.paymentLink) clearCart();
  }

  return (
    <main className="container-px mx-auto grid max-w-7xl gap-8 py-10 lg:grid-cols-[1fr_420px]">
      <section className="rounded-xl border border-border bg-card p-6">
        <p className="font-bold uppercase text-primary">Secure checkout</p>
        <h1 className="mt-2 text-3xl font-black">Shipping and payment</h1>
        <form className="mt-6 grid gap-4" onSubmit={submitCheckout}>
          <Input type="email" placeholder="Email address" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <Input type="tel" placeholder="Phone number e.g. 0712345678" value={phone} onChange={(event) => setPhone(event.target.value)} required />
          <Input placeholder="Delivery address" value={address} onChange={(event) => setAddress(event.target.value)} required />
          <div className="grid gap-3 sm:grid-cols-4">
            {(["MPESA", "KOPOKOPO", "STRIPE", "PAYPAL"] as Provider[]).map((item) => (
              <Button key={item} type="button" variant={provider === item ? "default" : "outline"} onClick={() => setProvider(item)}>
                {item === "KOPOKOPO" ? "Kopo Kopo" : item === "MPESA" ? "M-Pesa" : item}
              </Button>
            ))}
          </div>
          {provider === "KOPOKOPO" ? (
            <label className="grid gap-2 text-sm font-semibold">
              Kopo Kopo method
              <select className="h-11 rounded-lg border border-input bg-background px-3" value={kopokopoMethod} onChange={(event) => setKopokopoMethod(event.target.value as KopoMethod)}>
                <option value="STK_PUSH">STK Push</option>
                <option value="PAYMENT_LINK">Payment link</option>
                <option value="MANUAL_TILL">Manual till</option>
                <option value="MANUAL_PAYBILL">Manual paybill</option>
              </select>
            </label>
          ) : null}
          {message ? <p className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{message}</p> : null}
          {result ? <CheckoutResult result={result} /> : null}
          <Button type="submit" disabled={loading || items.length === 0}>{loading ? "Processing..." : `Pay ${formatMoney(total)}`}</Button>
        </form>
      </section>
      <aside className="h-fit rounded-xl border border-border bg-card p-6 lg:sticky lg:top-28">
        <h2 className="font-bold">Order summary</h2>
        <div className="mt-5 grid gap-3 text-sm">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between gap-3">
              <span>{item.name} x {item.quantity}</span>
              <strong>{formatMoney(item.price * item.quantity, item.currency)}</strong>
            </div>
          ))}
          {items.length === 0 ? <Link href="/shop" className="font-semibold text-primary">Add products before checkout</Link> : null}
          <div className="flex justify-between border-t border-border pt-3"><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
          <div className="flex justify-between"><span>Shipping</span><strong>{shipping ? formatMoney(shipping) : "Free"}</strong></div>
          <div className="flex justify-between"><span>VAT estimate</span><strong>{formatMoney(tax)}</strong></div>
          <div className="flex justify-between text-base"><span>Total</span><strong>{formatMoney(total)}</strong></div>
        </div>
      </aside>
    </main>
  );
}

function CheckoutResult({ result }: { result: Record<string, unknown> }) {
  const instructions = result.instructions as { instructions?: string; tillNumber?: string; paybillNumber?: string; accountNumber?: string } | undefined;

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/10 p-4 text-sm">
      <p className="font-bold text-primary">Checkout request created.</p>
      {typeof result.orderId === "string" ? <p className="mt-1">Order: {result.orderId}</p> : null}
      {typeof result.paymentLink === "string" ? <a className="mt-2 inline-block font-bold text-primary" href={result.paymentLink}>Open Kopo Kopo payment link</a> : null}
      {instructions ? (
        <div className="mt-2 grid gap-1">
          <p>{instructions.instructions}</p>
          {instructions.tillNumber ? <p>Till: <strong>{instructions.tillNumber}</strong></p> : null}
          {instructions.paybillNumber ? <p>Paybill: <strong>{instructions.paybillNumber}</strong></p> : null}
          {instructions.accountNumber ? <p>Account: <strong>{instructions.accountNumber}</strong></p> : null}
        </div>
      ) : null}
    </div>
  );
}
