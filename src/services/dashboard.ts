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
