import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ContactPage() {
  return (
    <main className="container-px mx-auto max-w-3xl py-14">
      <h1 className="text-4xl font-black">Contact ROSAYA</h1>
      <div className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-6">
        <Input placeholder="Name" />
        <Input placeholder="Email" />
        <textarea className="min-h-32 rounded-lg border border-input bg-background p-3" placeholder="How can we help?" />
        <Button>Send message</Button>
      </div>
    </main>
  );
}
