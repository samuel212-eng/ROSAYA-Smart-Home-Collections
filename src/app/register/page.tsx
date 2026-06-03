import { RegisterForm } from "@/components/auth/register-form";

export default function RegisterPage() {
  return (
    <main className="container-px mx-auto grid min-h-[70vh] max-w-md place-items-center py-10">
      <section className="w-full rounded-2xl border border-border bg-card p-6 shadow-premium">
        <h1 className="text-3xl font-black">Create account</h1>
        <RegisterForm />
      </section>
    </main>
  );
}
