"use client";
import { useState } from "react";
import { WorkspaceConfirmationModal } from "./workspace-confirmation-modal";

type Order = { id: string; orderNumber: string; status: string; totalPaise: number; paymentMethod: string; user: { name: string }; payment: { status: string; reconciliationNote?: string | null } | null; items: { productName: string; quantity: number }[] };
type Pending = { order: Order; next: string; label: string };

export function OrderAdmin({ initial }: { initial: Order[] }) {
  const [orders, setOrders] = useState(initial);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  function transitions(order: Order) {
    const result: { value: string; label: string }[] = [];
    if (order.status === "PAID" || (order.status === "PENDING" && order.paymentMethod === "COD")) result.push({ value: "SHIPPED", label: "Ship Product" });
    if (order.status === "SHIPPED") result.push({ value: "DELIVERED", label: order.paymentMethod === "COD" ? "Deliver & collect payment" : "Mark as delivered" });
    if (["PENDING", "PAID"].includes(order.status)) result.push({ value: "CANCELLED", label: "Cancel Order" });
    return result;
  }

  async function act() {
    if (!pending || busy) return;
    setBusy(true); setFeedback(null);
    const cancel = pending.next === "CANCELLED";
    try {
      const response = await fetch(cancel ? `/api/admin/orders/${pending.order.id}/cancel` : `/api/admin/orders/${pending.order.id}/status`, { method: cancel ? "POST" : "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(cancel ? { reason: "Cancelled by administrator" } : { status: pending.next }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update order");
      setOrders((old) => old.map((item) => item.id === pending.order.id ? { ...item, status: data.status, payment: data.payment ?? (pending.next === "DELIVERED" && item.paymentMethod === "COD" ? { ...item.payment!, status: "CAPTURED" } : item.payment) } : item));
      setFeedback({ kind: "success", text: `${pending.order.orderNumber} updated successfully.` }); setPending(null);
    } catch (caught) { setFeedback({ kind: "error", text: caught instanceof Error ? caught.message : "Could not update order" }); }
    finally { setBusy(false); }
  }

  return <><div className="page-heading"><div><p className="eyebrow">Fulfilment</p><h1>Orders</h1><p>Manage fulfilment separately from payment collection.</p></div></div>{feedback && <p className={feedback.kind} role={feedback.kind === "error" ? "alert" : "status"}>{feedback.text}</p>}<div className="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Fulfilment</th><th>Payment method</th><th>Payment status</th><th>Manage</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong></td><td>{order.user.name}</td><td>{order.items.map((item) => `${item.productName} ×${item.quantity}`).join(", ")}</td><td>₹{(order.totalPaise / 100).toFixed(2)}</td><td><span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span></td><td>{order.paymentMethod === "ONLINE" && order.payment?.status === "CAPTURED" ? "Prepaid" : order.paymentMethod}</td><td><span className={`status status-${(order.payment?.status ?? "pending").toLowerCase()}`}>{order.payment?.status ?? "PENDING"}</span>{order.payment?.reconciliationNote && <small className="reconciliation">{order.payment.reconciliationNote}</small>}</td><td>{transitions(order).length ? <select className="input action-select" defaultValue="" aria-label={`Manage ${order.orderNumber}`} onChange={(event) => { const action = transitions(order).find((item) => item.value === event.target.value); if (action) setPending({ order, next: action.value, label: action.label }); event.currentTarget.value = ""; }}><option value="" disabled>Actions…</option>{transitions(order).map((action) => <option key={action.value} value={action.value}>{action.label}</option>)}</select> : <span className="muted">No actions</span>}</td></tr>)}</tbody></table></div>
    {pending && <WorkspaceConfirmationModal title={pending.next === "CANCELLED" ? "Cancel this order?" : pending.next === "SHIPPED" ? "Ship this order?" : "Update this order?"} confirmLabel={pending.next === "CANCELLED" ? "Cancel Order" : pending.next === "SHIPPED" ? "Confirm Shipment" : "Confirm"} busyLabel={pending.next === "CANCELLED" ? "Cancelling…" : "Updating…"} destructive={pending.next === "CANCELLED"} busy={busy} onCancel={() => setPending(null)} onConfirm={act}><strong className="workspace-modal-reference">Order {pending.order.orderNumber}</strong>{pending.next === "SHIPPED" && <p>The fulfilment status will change to Shipped.</p>}{pending.next === "CANCELLED" && <><p>Reserved inventory will be restored once.</p>{pending.order.payment?.status === "CAPTURED" && <p>This is a prepaid order. Its captured payment will be flagged for manual refund reconciliation; it will not be falsely marked as refunded.</p>}</>}{pending.next === "DELIVERED" && <p>The fulfilment status will change to Delivered.{pending.order.paymentMethod === "COD" ? " Payment collection will be recorded." : ""}</p>}</WorkspaceConfirmationModal>}
  </>;
}
