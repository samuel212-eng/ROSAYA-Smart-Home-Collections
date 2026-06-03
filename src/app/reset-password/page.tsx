import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ResetPasswordPage() {
  return (
    <main className="container-px mx-auto grid min-h-[70vh] max-w-md place-items-center py-10">
      <section className="w-full rounded-2xl border border-border bg-card p-6">
        <h1 className="text-3xl font-black">Choose a new password</h1>
        <div className="mt-6 grid gap-4">
          <Input type="password" placeholder="New password" />
          <Input type="password" placeholder="Confirm password" />
          <Button>Update password</Button>
        </div>
      </section>
    </main>
  );
}
