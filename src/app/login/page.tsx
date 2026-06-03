import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <main className="container-px mx-auto grid min-h-[70vh] max-w-md place-items-center py-10">
      <section className="w-full rounded-2xl border border-border bg-card p-6 shadow-premium">
        <h1 className="text-3xl font-black">Welcome back</h1>
        <p className="mt-2 text-muted-foreground">Login with email/password or Google OAuth once credentials are configured.</p>
        <Suspense fallback={<p className="mt-6 text-sm text-muted-foreground">Loading login form...</p>}>
          <LoginForm />
        </Suspense>
        <p className="mt-5 text-sm text-muted-foreground">
          New to ROSAYA? <Link href="/register" className="font-bold text-primary">Create account</Link>
        </p>
      </section>
    </main>
  );
}
