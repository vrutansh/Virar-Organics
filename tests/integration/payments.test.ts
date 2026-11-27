import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { cancelOrder, createOrder } from "@/services/orders";
import { processCapturedPayment } from "@/services/payments";

const run = process.env.TEST_DATABASE_URL ? describe : describe.skip;
let userId = "", productId = "";

run("idempotent captured payments using real PostgreSQL", () => {
  beforeEach(async () => {
    await db.paymentEvent.deleteMany(); await db.payment.deleteMany(); await db.orderItem.deleteMany(); await db.order.deleteMany();
    await db.product.deleteMany(); await db.category.deleteMany(); await db.user.deleteMany();
    const user = await db.user.create({ data: { name: "Pay Test", email: `pay-${crypto.randomUUID()}@example.test`, passwordHash: "unused" } });
    userId = user.id;
    const category = await db.category.create({ data: { name: "Pay", slug: `pay-${crypto.randomUUID()}` } });
    const product = await db.product.create({ data: { name: "Pay product", slug: `pay-${crypto.randomUUID()}`, description: "Payment integration product", pricePaise: 5000, stock: 3, imageUrl: "/test.svg", categoryId: category.id } });
    productId = product.id;
  });
  afterAll(() => db.$disconnect());

  async function order() {
    const created = await createOrder(userId, { requestId: crypto.randomUUID(), items: [{ productId, quantity: 1 }], customerName: "Pay Test", phone: "9876543210", address: "12 Integration Test Road", city: "Virar", state: "Maharashtra", pinCode: "401303", paymentMethod: "ONLINE" });
    await db.payment.update({ where: { orderId: created.id }, data: { gatewayOrderId: `order_${crypto.randomUUID()}` } });
    return db.order.findUniqueOrThrow({ where: { id: created.id }, include: { payment: true } });
  }

  it("processes concurrent notifications with different event IDs only once", async () => {
    const created = await order();
    const event = { eventId: "evt-1", eventType: "payment.captured", gatewayOrderId: created.payment!.gatewayOrderId!, gatewayPaymentId: "pay-1", amount: 5000, currency: "INR", captured: true, payload: { event: "payment.captured" } };
    const results = await Promise.all([processCapturedPayment(event), processCapturedPayment({ ...event, eventId: "evt-2" })]);
    expect(results.filter((result) => !result.duplicate)).toHaveLength(1);
    expect((await db.order.findUnique({ where: { id: created.id } }))?.status).toBe("PAID");
    expect(await db.paymentEvent.count()).toBe(1);
  });

  it("rejects mismatched amount", async () => {
    const created = await order();
    await expect(processCapturedPayment({ eventId: "evt-bad", eventType: "payment.captured", gatewayOrderId: created.payment!.gatewayOrderId!, gatewayPaymentId: "pay-bad", amount: 1, currency: "INR", captured: true, payload: {} })).rejects.toThrow();
  });

  it("flags delayed capture after cancellation without reopening order", async () => {
    const created = await order(); await cancelOrder(created.id, "abandoned");
    await processCapturedPayment({ eventId: "evt-late", eventType: "payment.captured", gatewayOrderId: created.payment!.gatewayOrderId!, gatewayPaymentId: "pay-late", amount: 5000, currency: "INR", captured: true, payload: {} });
    expect((await db.order.findUnique({ where: { id: created.id } }))?.status).toBe("CANCELLED");
    expect((await db.payment.findUnique({ where: { orderId: created.id } }))?.status).toBe("REFUND_REQUIRED");
  });
});
