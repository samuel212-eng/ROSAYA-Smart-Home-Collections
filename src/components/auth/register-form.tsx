"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    const result = await response.json();
    setLoading(false);

    if (!response.ok) {
      setMessage(typeof result.error === "string" ? result.error : "Check your details and try again.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="mt-6 grid gap-4" onSubmit={register}>
      <Input placeholder="Full name" value={name} onChange={(event) => setName(event.target.value)} required />
      <Input type="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      <Input type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
      {message ? <p className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive">{message}</p> : null}
      <Button type="submit" disabled={loading}>{loading ? "Creating account..." : "Create secure account"}</Button>
    </form>
  );
}
