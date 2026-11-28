import crypto from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/webhooks/razorpay/route";
import { db } from "@/lib/db";
import { createOrder } from "@/services/orders";
const run = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const secret = "isolated-webhook-test-secret";
function request(body: string, eventId: string, signature = crypto.createHmac("sha256", secret).update(body).digest("hex")) { return new Request("http://localhost/api/webhooks/razorpay", { method: "POST", headers: { "content-type": "application/json", "x-razorpay-signature": signature, "x-razorpay-event-id": eventId }, body }); }
run("actual Razorpay webhook route with real PostgreSQL", () => {
  beforeEach(async () => { process.env.RAZORPAY_WEBHOOK_SECRET = secret; await db.paymentEvent.deleteMany(); await db.payment.deleteMany(); await db.orderItem.deleteMany(); await db.order.deleteMany(); await db.product.deleteMany(); await db.category.deleteMany(); await db.user.deleteMany(); });
  afterAll(() => db.$disconnect());
  it("reconciles a signed capture without a browser callback and safely replays it", async () => {
    const user = await db.user.create({ data: { name: "Webhook Customer", email: `webhook-${crypto.randomUUID()}@example.test`, passwordHash: "unused" } });
    const category = await db.category.create({ data: { name: "Webhook", slug: `webhook-${crypto.randomUUID()}` } });
    const product = await db.product.create({ data: { name: "Webhook product", slug: `webhook-product-${crypto.randomUUID()}`, description: "Synthetic webhook integration product", pricePaise: 7500, stock: 3, imageUrl: "/test.svg", categoryId: category.id } });
    const order = await createOrder(user.id, { requestId: crypto.randomUUID(), items: [{ productId: product.id, quantity: 1 }], customerName: user.name, phone: "9876543210", address: "12 Webhook Test Road", city: "Virar", state: "Maharashtra", pinCode: "401303", paymentMethod: "ONLINE" });
    const gatewayOrderId = `order_${crypto.randomUUID()}`, gatewayPaymentId = `pay_${crypto.randomUUID()}`; await db.payment.update({ where: { orderId: order.id }, data: { gatewayOrderId } });
    const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: gatewayPaymentId, order_id: gatewayOrderId, amount: 7500, currency: "INR", captured: true } } } });
    const responses = await Promise.all([POST(request(body, "evt-webhook-replay")), POST(request(body, "evt-webhook-replay"))]);
    expect(responses.every((response) => response.ok)).toBe(true); expect(await db.order.findUnique({ where: { id: order.id } })).toMatchObject({ status: "PAID" }); expect(await db.payment.findUnique({ where: { orderId: order.id } })).toMatchObject({ status: "CAPTURED", gatewayPaymentId }); expect(await db.paymentEvent.count()).toBe(1); expect((await db.product.findUnique({ where: { id: product.id } }))?.stock).toBe(2);
  });
  it("rejects an invalid webhook signature before changing data", async () => { const body = JSON.stringify({ event: "payment.captured", payload: {} }); const response = await POST(request(body, "evt-invalid", "0".repeat(64))); expect(response.status).toBe(401); expect(await db.paymentEvent.count()).toBe(0); });
});
