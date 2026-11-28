"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/store/cart-context";

declare global { interface Window { Razorpay: new(options: Record<string, unknown>) => { open: () => void; on: (event: string, callback: (response: { error?: { description?: string } }) => void) => void } } }

export default function Checkout() {
  const { items, total, clear } = useCart();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const requestId = useRef(crypto.randomUUID());
  const formRef = useRef<HTMLFormElement>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<string | null>(null);
  const router = useRouter();
  useEffect(() => { const saved = sessionStorage.getItem("virar-checkout-details"); if (saved && formRef.current) { const values = JSON.parse(saved) as Record<string, string>; Object.entries(values).forEach(([name, value]) => { const field = formRef.current?.elements.namedItem(name); if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) field.value = value; }); } else fetch("/api/auth/me", { cache: "no-store" }).then((response) => response.json()).then((user) => { const name = formRef.current?.elements.namedItem("customerName"); if (user?.name && name instanceof HTMLInputElement && !name.value) name.value = user.name; }).catch(() => undefined); }, []);
  function preserve(form: HTMLFormElement) { const values: Record<string, string> = {}; new FormData(form).forEach((value, key) => { if (typeof value === "string") values[key] = value; }); sessionStorage.setItem("virar-checkout-details", JSON.stringify(values)); }
  function clearCheckout() { sessionStorage.removeItem("virar-checkout-details"); clear(); }
  async function pollPayment(orderId: string) { setConfirming(orderId); for (let attempt = 0; attempt < 5; attempt++) { await new Promise((resolve) => setTimeout(resolve, 2000)); const response = await fetch(`/api/orders/${orderId}`, { cache: "no-store" }); if (!response.ok) continue; const order = await response.json(); if (order.payment?.status === "CAPTURED") { clearCheckout(); router.push("/orders?payment=success"); router.refresh(); return; } } setError("Payment was received and is still being confirmed. Do not pay again; refresh My Orders shortly."); }

  async function openPayment(order: { id: string; payment: { method: string } }) {
    if (order.payment.method === "COD") { clearCheckout(); router.push("/orders"); router.refresh(); return; }
    const response = await fetch("/api/payments/razorpay/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: order.id }) });
    const gateway = await response.json();
    if (!response.ok) throw new Error(gateway.error);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onerror = () => setError("Razorpay Checkout could not load. Your order remains reserved; retry payment from checkout or contact support.");
    script.onload = () => {
      const checkout = new window.Razorpay({
        key: gateway.keyId, amount: gateway.amount, currency: "INR", order_id: gateway.gatewayOrderId, name: "Virar Organics",
        modal: { ondismiss: () => setError("Payment window closed. No payment success has been assumed; your pending order is visible in My Orders.") },
        handler: async (payment: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const verified = await fetch("/api/payments/razorpay/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: order.id, ...payment }) });
          const result = await verified.json();
          if (!verified.ok) return setError(result.error ?? "Payment response could not be verified");
          if (result.captured) { clearCheckout(); router.push("/orders?payment=success"); router.refresh(); } else await pollPayment(order.id);
        },
      });
      checkout.on("payment.failed", (response) => setError(response.error?.description ?? "Payment failed. You can retry without creating another order."));
      checkout.open();
    };
    document.body.appendChild(script);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); preserve(event.currentTarget);
    try {
      const form = new FormData(event.currentTarget);
      const body = { ...Object.fromEntries(form), requestId: requestId.current, items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })) };
      const response = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (response.status === 401) { router.push("/login?next=%2Fcheckout"); return; }
      if (!response.ok) throw new Error(data.error);
      await openPayment(data);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Checkout failed"); }
    finally { setBusy(false); }
  }

  if (!items.length) return <main className="container section"><p>Your cart is empty.</p></main>;
  const validate = (event: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) => setFieldErrors((old) => ({ ...old, [event.currentTarget.name]: event.currentTarget.validationMessage }));
  return <main className="container section"><form ref={formRef} className="card stack" onSubmit={submit} onInput={(event) => { if (formRef.current) preserve(formRef.current); const target = event.target; if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) setFieldErrors((old) => ({ ...old, [target.name]: "" })); }} style={{ maxWidth: 650, margin: "auto" }}>
    <h1>Delivery & payment</h1><p>Estimated cart total: <strong>₹{(total / 100).toFixed(2)}</strong>. The server recalculates it before accepting the order.</p>
    {error && <p className="error" role="alert">{error}</p>}{confirming && <p className="payment-confirming" role="status">Confirming your payment… Please keep this page open.</p>}
    <label className="label">Full name <span className="required">Required</span><input className="input" name="customerName" autoComplete="name" placeholder="e.g. Aarav Shah" required minLength={2} onInvalid={validate} aria-describedby={fieldErrors.customerName ? "customerName-error" : undefined} />{fieldErrors.customerName && <small className="field-error" id="customerName-error">{fieldErrors.customerName}</small>}</label>
    <label className="label">Phone number <span className="required">Required</span><input className="input" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. +91 98765 43210" pattern="(?:\+91[\s-]?)?[6-9][0-9\s-]{9,13}" required onInvalid={validate} />{fieldErrors.phone ? <small className="field-error">{fieldErrors.phone}</small> : <small>Enter a 10-digit Indian mobile number, with or without +91.</small>}</label>
    <label className="label">Delivery address <span className="required">Required</span><textarea className="input" name="address" autoComplete="street-address" placeholder="e.g. Flat 302, Green Park Apartments, near Virar railway station" required minLength={8} onInvalid={validate} />{fieldErrors.address && <small className="field-error">{fieldErrors.address}</small>}</label>
    <div className="grid">
      <label className="label">City <span className="required">Required</span><input className="input" name="city" autoComplete="address-level2" placeholder="e.g. Virar" required minLength={2} onInvalid={validate} />{fieldErrors.city && <small className="field-error">{fieldErrors.city}</small>}</label>
      <label className="label">State <span className="required">Required</span><input className="input" name="state" autoComplete="address-level1" placeholder="e.g. Maharashtra" required minLength={2} onInvalid={validate} />{fieldErrors.state && <small className="field-error">{fieldErrors.state}</small>}</label>
      <label className="label">PIN code <span className="required">Required</span><input className="input" name="pinCode" inputMode="numeric" autoComplete="postal-code" placeholder="e.g. 401303" pattern="[0-9]{6}" minLength={6} maxLength={6} required onInvalid={validate} />{fieldErrors.pinCode ? <small className="field-error">{fieldErrors.pinCode}</small> : <small>Enter a valid six-digit Indian PIN code.</small>}</label>
    </div>
    <label className="label">Payment<select className="input" name="paymentMethod"><option value="COD">Cash on Delivery</option><option value="ONLINE">Razorpay TEST</option></select></label>
    <button className="btn" disabled={busy || Boolean(confirming)}>{confirming ? "Confirming payment…" : busy ? "Creating order…" : "Place order"}</button>
  </form></main>;
}
