import { OrderStatus, PaymentMethod, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { checkoutSchema } from "@/lib/validation";

export async function createOrder(userId: string, raw: unknown) {
  const input = checkoutSchema.parse(raw);
  const existing = await db.order.findUnique({ where: { checkoutRequestId: input.requestId }, include: { items: true, payment: true } });
  if (existing) return existing;
  const quantities = new Map<string, number>();
  for (const item of input.items) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  const items = [...quantities].sort(([a], [b]) => a.localeCompare(b));
  try {
    return await db.$transaction(async (tx) => {
      const products = await tx.product.findMany({ where: { id: { in: items.map(([id]) => id) }, deletedAt: null } });
      const byId = new Map(products.map((p) => [p.id, p]));
      if (products.length !== items.length) throw new AppError("One or more products are unavailable", 409, "STOCK_CONFLICT");
      for (const [id, quantity] of items) {
        const result = await tx.product.updateMany({ where: { id, deletedAt: null, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
        if (result.count !== 1) throw new AppError(`${byId.get(id)?.name ?? "Product"} has insufficient stock`, 409, "STOCK_CONFLICT");
      }
      const totalPaise = items.reduce((sum, [id, q]) => sum + byId.get(id)!.pricePaise * q, 0);
      return tx.order.create({
        data: { orderNumber: `VO-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`, userId, status: "PENDING", paymentMethod: input.paymentMethod, totalPaise, customerName: input.customerName, phone: input.phone, address: input.address, city: input.city, state: input.state, pinCode: input.pinCode, checkoutRequestId: input.requestId,
          items: { create: items.map(([id, quantity]) => ({ productId: id, productName: byId.get(id)!.name, unitPricePaise: byId.get(id)!.pricePaise, quantity, lineTotalPaise: byId.get(id)!.pricePaise * quantity })) },
          payment: { create: { method: input.paymentMethod, amountPaise: totalPaise, status: "PENDING" } } },
        include: { items: true, payment: true },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, maxWait: 10_000, timeout: 20_000 });
  } catch (e) {
    if (e instanceof AppError) throw e;
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const duplicate = await db.order.findUnique({ where: { checkoutRequestId: input.requestId }, include: { items: true, payment: true } });
      if (duplicate) return duplicate;
    }
    throw e;
  }
}

const transitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PAID", "SHIPPED", "CANCELLED"], PAID: ["SHIPPED", "CANCELLED"], SHIPPED: ["DELIVERED"], DELIVERED: [], CANCELLED: [],
};
export async function changeOrderStatus(orderId: string, next: OrderStatus) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { payment: true } });
    if (!order) throw new AppError("Order not found", 404, "NOT_FOUND");
    if (!transitions[order.status].includes(next)) throw new AppError(`Cannot change ${order.status} to ${next}`, 409, "INVALID_TRANSITION");
    if (next === "PAID") throw new AppError("Only verified payment processing can mark an order paid", 409, "INVALID_TRANSITION");
    if (order.paymentMethod === PaymentMethod.ONLINE && order.status === "PENDING" && next === "SHIPPED") throw new AppError("Online orders must have verified payment before shipping", 409, "INVALID_TRANSITION");
    if (next === "DELIVERED" && order.paymentMethod === PaymentMethod.COD) {
      await tx.payment.update({ where: { orderId }, data: { status: "CAPTURED", capturedAt: new Date() } });
    }
    return tx.order.update({ where: { id: orderId }, data: { status: next } });
  }, { maxWait: 10_000, timeout: 20_000 });
}

export async function cancelOrder(orderId: string, reason: string) {
  return db.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({ where: { id: orderId, status: { in: ["PENDING", "PAID"] }, stockRestoredAt: null }, data: { status: "CANCELLED", stockRestoredAt: new Date(), cancelledAt: new Date(), cancellationReason: reason } });
    if (claimed.count === 0) {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) throw new AppError("Order not found", 404, "NOT_FOUND");
      if (order.status === "CANCELLED") return order;
      throw new AppError("This order can no longer be cancelled", 409, "INVALID_TRANSITION");
    }
    const items = await tx.orderItem.findMany({ where: { orderId, productId: { not: null } } });
    for (const item of items) await tx.product.update({ where: { id: item.productId! }, data: { stock: { increment: item.quantity } } });
    const payment = await tx.payment.findUnique({ where: { orderId } });
    if (payment?.status === "CAPTURED") await tx.payment.update({ where: { orderId }, data: { status: "REFUND_REQUIRED", reconciliationNote: "Order cancelled after collection; manual refund required." } });
    return tx.order.findUniqueOrThrow({ where: { id: orderId } });
  }, { maxWait: 10_000, timeout: 20_000 });
}

