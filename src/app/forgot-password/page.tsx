import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  return (
    <main className="container-px mx-auto grid min-h-[70vh] max-w-md place-items-center py-10">
      <section className="w-full rounded-2xl border border-border bg-card p-6">
        <h1 className="text-3xl font-black">Reset password</h1>
        <p className="mt-2 text-muted-foreground">Password reset token delivery is ready for email provider integration.</p>
        <div className="mt-6 flex gap-3">
          <Input type="email" placeholder="Email address" />
          <Button>Send</Button>
        </div>
      </section>
    </main>
  );
}
