import { db } from "@/lib/db";
import { monthUtcRange, todayUtcRange } from "@/lib/time";
export async function dashboardMetrics() {
  const today = todayUtcRange(), month = monthUtcRange();
  const [ordersToday, revenue, newLeads] = await Promise.all([
    db.order.count({ where: { createdAt: { gte: today.start, lte: today.end } } }),
    db.payment.aggregate({ _sum: { amountPaise: true }, where: { status: "CAPTURED", capturedAt: { gte: month.start, lte: month.end }, order: { status: { not: "CANCELLED" } } } }),
    db.lead.count({ where: { status: "NEW" } }),
  ]);
  return { ordersToday, revenuePaise: revenue._sum.amountPaise ?? 0, newLeads };
}
