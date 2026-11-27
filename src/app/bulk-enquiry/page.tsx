"use client";
import { FormEvent, useState } from "react";

export default function Enquiry() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const form = event.currentTarget; const values = new FormData(form);
    const response = await fetch("/api/enquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(values), quantity: Number(values.get("quantity")) }) });
    const data = await response.json(); setBusy(false);
    if (!response.ok) return setError(data.error ?? "Could not submit enquiry");
    setMessage("Thanks—your enquiry is now with our sales team."); form.reset();
  }
  return <main className="container section"><form className="card stack" onSubmit={submit} style={{ maxWidth: 620, margin: "auto" }} noValidate>
    <h1>Bulk order enquiry</h1>{message && <p className="success">{message}</p>}{error && <p className="error" role="alert">{error}</p>}
    <label className="label">Name<input className="input" name="name" autoComplete="name" required /></label>
    <label className="label">Phone<input className="input" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="9876543210" required /><small>Enter a 10-digit Indian mobile number, with or without +91.</small></label>
    <label className="label">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
    <label className="label">Product<input className="input" name="product" required /></label>
    <label className="label">Quantity<input className="input" name="quantity" type="number" min={1} required /></label>
    <label className="label">Message<textarea className="input" name="message" minLength={5} required /></label>
    <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send enquiry"}</button>
  </form></main>;
}
