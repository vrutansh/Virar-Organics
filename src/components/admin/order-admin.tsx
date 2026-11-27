"use client";
import { useState } from "react";
type Order = { id: string; orderNumber: string; status: string; totalPaise: number; paymentMethod: string; user: { name: string }; payment: { status: string } | null; items: { productName: string; quantity: number }[] };

export function OrderAdmin({ initial }: { initial: Order[] }) {
  const [orders, setOrders] = useState(initial);
  const [error, setError] = useState("");
  async function act(id: string, url: string, body: object) {
    setError("");
    const response = await fetch(url, { method: url.endsWith("status") ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) return setError(data.error);
    setOrders(orders.map((item) => item.id === id ? { ...item, status: data.status, payment: data.payment ?? item.payment } : item));
  }
  return <><h1>Orders</h1>{error && <p className="error">{error}</p>}<div style={{ overflowX: "auto" }}><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Actions</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}>
    <td>{order.orderNumber}</td><td>{order.user.name}</td><td>{order.items.map((item) => `${item.productName} ×${item.quantity}`).join(", ")}</td><td>₹{(order.totalPaise / 100).toFixed(2)}</td><td><span className="badge">{order.status}</span></td><td>{order.paymentMethod} / {order.payment?.status}</td>
    <td style={{ display: "flex", gap: 6 }}>{(order.status === "PAID" || (order.status === "PENDING" && order.paymentMethod === "COD")) && <button className="btn" onClick={() => act(order.id, `/api/admin/orders/${order.id}/status`, { status: "SHIPPED" })}>Ship</button>}{order.status === "SHIPPED" && <button className="btn" onClick={() => act(order.id, `/api/admin/orders/${order.id}/status`, { status: "DELIVERED" })}>Deliver</button>}{["PENDING", "PAID"].includes(order.status) && <button className="btn danger" onClick={() => confirm("Cancel and restore stock?") && act(order.id, `/api/admin/orders/${order.id}/cancel`, { reason: "Cancelled by administrator" })}>Cancel</button>}</td>
  </tr>)}</tbody></table></div></>;
}
