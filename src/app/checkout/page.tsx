"use client";
import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/store/cart-context";

declare global { interface Window { Razorpay: new(options: Record<string, unknown>) => { open: () => void; on: (event: string, callback: (response: { error?: { description?: string } }) => void) => void } } }

export default function Checkout() {
  const { items, total, clear } = useCart();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const requestId = useRef(crypto.randomUUID());
  const router = useRouter();

  async function openPayment(order: { id: string; payment: { method: string } }) {
    if (order.payment.method === "COD") { clear(); router.push("/orders"); router.refresh(); return; }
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
          clear(); router.push("/orders"); router.refresh();
        },
      });
      checkout.on("payment.failed", (response) => setError(response.error?.description ?? "Payment failed. You can retry without creating another order."));
      checkout.open();
    };
    document.body.appendChild(script);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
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
  return <main className="container section"><form className="card stack" onSubmit={submit} style={{ maxWidth: 650, margin: "auto" }} noValidate>
    <h1>Delivery & payment</h1><p>Estimated cart total: <strong>₹{(total / 100).toFixed(2)}</strong>. The server recalculates it before accepting the order.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <label className="label">Name<input className="input" name="customerName" autoComplete="name" required minLength={2} /></label>
    <label className="label">Phone<input className="input" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="9876543210" required /><small>Enter a 10-digit Indian mobile number, with or without +91.</small></label>
    <label className="label">Address<textarea className="input" name="address" autoComplete="street-address" required minLength={8} /></label>
    <div className="grid">
      <label className="label">City<input className="input" name="city" autoComplete="address-level2" required /></label>
      <label className="label">State<input className="input" name="state" autoComplete="address-level1" required /></label>
      <label className="label">PIN code<input className="input" name="pinCode" inputMode="numeric" autoComplete="postal-code" placeholder="401303" minLength={6} maxLength={6} required /><small>Enter a valid six-digit Indian PIN code.</small></label>
    </div>
    <label className="label">Payment<select className="input" name="paymentMethod"><option value="COD">Cash on Delivery</option><option value="ONLINE">Razorpay TEST</option></select></label>
    <button className="btn" disabled={busy}>{busy ? "Creating order…" : "Place order"}</button>
  </form></main>;
}
