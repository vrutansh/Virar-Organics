import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";

export type CapturedPayment = { eventId: string; eventType: string; gatewayOrderId: string; gatewayPaymentId: string; amount: number; currency: string; captured: boolean; payload: Prisma.InputJsonValue };
export function verifyWebhook(raw: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export async function processCapturedPayment(p: CapturedPayment) {
  if (!p.captured || p.currency !== "INR") throw new AppError("Payment is not a captured INR payment", 400, "INVALID_PAYMENT");
  try {
    return await db.$transaction(async (tx) => {
      const old = await tx.paymentEvent.findUnique({ where: { gatewayEventId: p.eventId } });
      if (old) return { duplicate: true };
      const payment = await tx.payment.findUnique({ where: { gatewayOrderId: p.gatewayOrderId }, include: { order: true } });
      if (!payment || payment.amountPaise !== p.amount) throw new AppError("Gateway order or amount does not match", 400, "PAYMENT_MISMATCH");
      if (payment.gatewayPaymentId === p.gatewayPaymentId) return { duplicate: true };
      if (payment.gatewayPaymentId) throw new AppError("Payment already has a different gateway payment ID", 409, "PAYMENT_CONFLICT");
      const cancelled = payment.order.status === "CANCELLED";
      const claimed = await tx.payment.updateMany({ where: { id: payment.id, status: "PENDING", gatewayPaymentId: null }, data: { gatewayPaymentId: p.gatewayPaymentId, capturedAt: new Date(), status: cancelled ? "REFUND_REQUIRED" : "CAPTURED", reconciliationNote: cancelled ? "Captured after cancellation; manual refund required." : null } });
      if (claimed.count === 0) {
        const current = await tx.payment.findUniqueOrThrow({ where: { id: payment.id } });
        if (current.gatewayPaymentId === p.gatewayPaymentId) return { duplicate: true };
        throw new AppError("Payment was processed concurrently with different gateway data", 409, "PAYMENT_CONFLICT");
      }
      await tx.paymentEvent.create({ data: { gatewayEventId: p.eventId, eventType: p.eventType, gatewayPaymentId: p.gatewayPaymentId, orderId: payment.orderId, payload: p.payload } });
      if (!cancelled && payment.order.status === "PENDING") await tx.order.update({ where: { id: payment.orderId }, data: { status: "PAID" } });
      return { duplicate: false };
    }, { maxWait: 10_000, timeout: 20_000 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const [event, payment] = await Promise.all([
        db.paymentEvent.findUnique({ where: { gatewayEventId: p.eventId } }),
        db.payment.findUnique({ where: { gatewayPaymentId: p.gatewayPaymentId } }),
      ]);
      if (event || payment) return { duplicate: true };
    }
    throw e;
  }
}

