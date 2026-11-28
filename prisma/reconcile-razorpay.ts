import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { razorpayClient } from "../src/lib/razorpay";
import { processCapturedPayment } from "../src/services/payments";
const db = new PrismaClient();
async function main() {
  const apply = process.argv.includes("--apply");
  const orderArg = process.argv.find((arg) => arg.startsWith("--order="))?.slice(8);
  const candidates = await db.order.findMany({ where: { ...(orderArg ? { OR: [{ id: orderArg }, { orderNumber: orderArg }] } : { status: "PENDING" }), paymentMethod: "ONLINE", payment: { gatewayOrderId: { not: null } } }, include: { payment: true }, orderBy: { createdAt: "desc" } });
  console.log(`Inspecting ${candidates.length} pending online order(s); mode=${apply ? "apply" : "dry-run"}.`);
  for (const order of candidates) {
    const response = await razorpayClient().orders.fetchPayments(order.payment!.gatewayOrderId!);
    const captured = response.items.find((item) => (item.captured === true || item.status === "captured") && item.order_id === order.payment!.gatewayOrderId && Number(item.amount) === order.payment!.amountPaise && item.currency === order.payment!.currency);
    console.log(JSON.stringify({ orderId: order.id, orderNumber: order.orderNumber, localOrderStatus: order.status, localPaymentStatus: order.payment!.status, gatewayOrderId: order.payment!.gatewayOrderId, providerPaymentId: captured?.id ?? null, providerStatus: captured?.status ?? response.items[0]?.status ?? "none", amountMatches: Boolean(captured) }));
    if (apply && captured) await processCapturedPayment({ eventId: `reconciliation:${captured.id}`, eventType: "manual.reconciliation", gatewayOrderId: captured.order_id, gatewayPaymentId: captured.id, amount: Number(captured.amount), currency: captured.currency, captured: true, payload: { source: "targeted_reconciliation", paymentId: captured.id } });
  }
  if (!apply) console.log("No database changes made. Add --apply after reviewing the provider-verified results.");
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }).finally(() => db.$disconnect());
