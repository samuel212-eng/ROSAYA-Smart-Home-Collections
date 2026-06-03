const faqs = [
  ["Do products work together?", "Product pages and AI recommendations surface compatibility details for smart home bundles."],
  ["Do you support M-Pesa?", "Yes. The backend includes Daraja STK Push and webhook processing."],
  ["Can I track delivery?", "Orders create delivery tracking records once payment is confirmed."]
];

export default function FaqPage() {
  return (
    <main className="container-px mx-auto max-w-4xl py-14">
      <h1 className="text-4xl font-black">FAQ</h1>
      <div className="mt-8 grid gap-4">
        {faqs.map(([q, a]) => (
          <article key={q} className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-bold">{q}</h2>
            <p className="mt-2 text-muted-foreground">{a}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
