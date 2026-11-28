"use client";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/store/cart-context";
import { ProductImage } from "@/components/store/product-image";

export default function Cart() {
  const { items, update, remove, total } = useCart();
  const [message, setMessage] = useState("");
  function removeItem(productId: string, name: string) { remove(productId); setMessage(`${name} removed from your basket.`); }
  return <main className="container section cart-page"><p className="eyebrow">Your selection</p><h1>Basket</h1>{message && <p className="success" role="status" aria-live="polite">{message}</p>}{!items.length ? <div className="empty-state"><span>V</span><h2>Your basket is waiting.</h2><p>Explore the pantry and add something good for the everyday.</p><Link className="btn" href="/products">Shop products</Link></div> : <div className="cart-layout"><div className="cart-items">{items.map((item) => <article className="cart-item" key={item.productId}><ProductImage src={item.imageUrl} alt={item.name} /><div><h2>{item.name}</h2><p>₹{(item.pricePaise / 100).toFixed(2)} each</p><button type="button" className="btn compact danger" aria-label={`Remove ${item.name} from basket`} onClick={() => removeItem(item.productId, item.name)}><span aria-hidden="true">×</span>&nbsp; Remove from basket</button></div><label>Qty<input className="input" type="number" inputMode="numeric" min={1} max={item.stock} value={item.quantity} onChange={(event) => update(item.productId, Number(event.target.value))} /></label><strong>₹{(item.pricePaise * item.quantity / 100).toFixed(2)}</strong></article>)}</div><aside className="order-summary"><p className="eyebrow">Order summary</p><div><span>Subtotal</span><strong>₹{(total / 100).toFixed(2)}</strong></div><div><span>Delivery</span><strong>₹0.00</strong></div><div className="summary-total"><span>Total</span><strong>₹{(total / 100).toFixed(2)}</strong></div><Link className="btn" href="/checkout">Continue to checkout</Link><Link className="text-link" href="/products">Continue shopping</Link></aside></div>}</main>;
}
