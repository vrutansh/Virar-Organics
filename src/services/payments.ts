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
      if (payment.gatewayPaymentId && payment.gatewayPaymentId !== p.gatewayPaymentId) throw new AppError("Payment already has a different gateway payment ID", 409, "PAYMENT_CONFLICT");
      const cancelled = payment.order.status === "CANCELLED";
      await tx.payment.update({ where: { id: payment.id }, data: { gatewayPaymentId: p.gatewayPaymentId, capturedAt: payment.capturedAt ?? new Date(), status: cancelled ? "REFUND_REQUIRED" : "CAPTURED", reconciliationNote: cancelled ? "Captured after cancellation; manual refund required." : null } });
      await tx.paymentEvent.create({ data: { gatewayEventId: p.eventId, eventType: p.eventType, gatewayPaymentId: p.gatewayPaymentId, orderId: payment.orderId, payload: p.payload } });
      if (!cancelled && payment.order.status === "PENDING") await tx.order.update({ where: { id: payment.orderId }, data: { status: "PAID" } });
      return { duplicate: false };
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { duplicate: true };
    throw e;
  }
}

