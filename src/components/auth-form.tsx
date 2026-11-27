"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AuthForm({ mode, nextPath = "" }: { mode: "login" | "register"; nextPath?: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) return setError(data.error ?? "Authentication failed");
    const destination = safeNext || (data.user.role === "SALES_EXECUTIVE" ? "/admin/leads" : data.user.role === "ADMIN" ? "/admin" : "/products");
    router.push(destination);
    router.refresh();
  }

  const alternate = mode === "login" ? `/register${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ""}` : `/login${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ""}`;
  return <form className="auth-card stack" onSubmit={submit}>
    <p className="eyebrow">{mode === "login" ? "Welcome back" : "Join the pantry"}</p><h1>{mode === "login" ? "Sign in to your account" : "Create account"}</h1>
    {error && <p className="error">{error}</p>}
    {mode === "register" && <label className="label">Name<input className="input" name="name" required minLength={2} /></label>}
    <label className="label">Email<input className="input" name="email" type="email" required /></label>
    <label className="label">Password<input className="input" name="password" type="password" required minLength={mode === "register" ? 8 : 1} /></label>
    <button className="btn" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
    <p>{mode === "login" ? "New here?" : "Already registered?"} <Link href={alternate}>{mode === "login" ? "Create an account" : "Login"}</Link></p>
  </form>;
}
