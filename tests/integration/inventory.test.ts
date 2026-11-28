import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { cancelOrder, createOrder } from "@/services/orders";
const run = process.env.TEST_DATABASE_URL ? describe : describe.skip;
let firstUserId = "", secondUserId = "", availableId = "", unavailableId = "";
const input = (requestId: string, productId: string, extra?: string) => ({ requestId, items: [{ productId, quantity: 1 }, ...(extra ? [{ productId: extra, quantity: 1 }] : [])], customerName: "Test Buyer", phone: "9876543210", address: "12 Integration Test Road", city: "Virar", state: "Maharashtra", pinCode: "401303", paymentMethod: "COD" as const });

run("atomic inventory using real PostgreSQL", () => {
  beforeEach(async () => {
    await db.paymentEvent.deleteMany(); await db.payment.deleteMany(); await db.orderItem.deleteMany(); await db.order.deleteMany(); await db.product.deleteMany(); await db.category.deleteMany(); await db.user.deleteMany();
    const users = await Promise.all(["first", "second"].map((name) => db.user.create({ data: { name, email: `${name}-${crypto.randomUUID()}@example.test`, passwordHash: "unused" } })));
    firstUserId = users[0].id; secondUserId = users[1].id;
    const category = await db.category.create({ data: { name: "Test", slug: `test-${crypto.randomUUID()}` } });
    const products = await Promise.all([db.product.create({ data: { name: "Last item", slug: `last-${crypto.randomUUID()}`, description: "Integration test product", pricePaise: 1000, stock: 1, imageUrl: "/test.svg", categoryId: category.id } }), db.product.create({ data: { name: "Unavailable", slug: `none-${crypto.randomUUID()}`, description: "Integration test product", pricePaise: 2000, stock: 0, imageUrl: "/test.svg", categoryId: category.id } })]);
    availableId = products[0].id; unavailableId = products[1].id;
  });
  afterAll(() => db.$disconnect());
  it("allows exactly one of two simultaneous customers to buy the last item", async () => {
    const results = await Promise.allSettled([createOrder(firstUserId, input(crypto.randomUUID(), availableId)), createOrder(secondUserId, input(crypto.randomUUID(), availableId))]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect(await db.product.findUnique({ where: { id: availableId } })).toMatchObject({ stock: 0 });
    expect(await db.order.count()).toBe(1);
  });
  it("rolls back every item when one item is unavailable", async () => {
    await expect(createOrder(firstUserId, input(crypto.randomUUID(), availableId, unavailableId))).rejects.toThrow();
    expect((await db.product.findUnique({ where: { id: availableId } }))?.stock).toBe(1);
    expect(await db.order.count()).toBe(0);
  });
  it("concurrent and repeated cancellation restores stock exactly once", async () => {
    const order = await createOrder(firstUserId, input(crypto.randomUUID(), availableId));
    await Promise.all([cancelOrder(order.id, "test"), cancelOrder(order.id, "test")]);
    await cancelOrder(order.id, "test again");
    expect((await db.product.findUnique({ where: { id: availableId } }))?.stock).toBe(1);
    expect((await db.order.findUnique({ where: { id: order.id } }))?.status).toBe("CANCELLED");
  });
});
