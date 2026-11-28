import { db } from "@/lib/db";
import { monthUtcRange, todayUtcRange } from "@/lib/time";
export async function dashboardMetrics() {
  const today = todayUtcRange(), month = monthUtcRange();
  const [metrics] = await db.$queryRaw<Array<{ ordersToday: bigint; revenuePaise: bigint; newLeads: bigint }>>`
    SELECT
      (SELECT COUNT(*) FROM "Order" WHERE "createdAt" BETWEEN ${today.start} AND ${today.end}) AS "ordersToday",
      (SELECT COALESCE(SUM(p."amountPaise"), 0) FROM "Payment" p JOIN "Order" o ON o.id = p."orderId" WHERE p.status = 'CAPTURED'::"PaymentStatus" AND p."capturedAt" BETWEEN ${month.start} AND ${month.end} AND o.status <> 'CANCELLED'::"OrderStatus") AS "revenuePaise",
      (SELECT COUNT(*) FROM "Lead" WHERE status = 'NEW'::"LeadStatus") AS "newLeads"
  `;
  return { ordersToday: Number(metrics.ordersToday), revenuePaise: Number(metrics.revenuePaise), newLeads: Number(metrics.newLeads) };
}
export async function dashboardSummary() {
  const range = todayUtcRange();
  const [metrics, recentOrders, followUps] = await Promise.all([
    dashboardMetrics(),
    db.order.findMany({ take: 5, orderBy: { createdAt: "desc" }, select: { id: true, orderNumber: true, status: true, totalPaise: true, customerName: true } }),
    db.lead.findMany({ take: 5, where: { followUpAt: { gte: range.start, lte: range.end }, status: { in: ["NEW", "CONTACTED"] } }, orderBy: { followUpAt: "asc" }, select: { id: true, name: true, product: true, status: true, followUpAt: true } }),
  ]);
  return { ...metrics, recentOrders, followUps };
}
