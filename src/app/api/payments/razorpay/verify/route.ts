import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError, errorResponse } from "@/lib/errors";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { razorpayClient } from "@/lib/razorpay";
import { processCapturedPayment } from "@/services/payments";
import { assertSameOrigin } from "@/lib/security";
import { z } from "zod";

const schema = z.object({ orderId: z.string().min(1), razorpay_order_id: z.string().min(1), razorpay_payment_id: z.string().min(1), razorpay_signature: z.string().min(1) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(["CUSTOMER"]);
    const input = schema.parse(await request.json());
    const payment = await db.payment.findFirst({ where: { orderId: input.orderId, gatewayOrderId: input.razorpay_order_id, order: { userId: user.id } }, select: { status: true, amountPaise: true, currency: true, gatewayOrderId: true } });
    if (!payment) throw new AppError("Payment order not found", 404, "NOT_FOUND");
    if (!verifyCheckoutSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) throw new AppError("Invalid payment signature", 401, "INVALID_SIGNATURE");
    const providerPayment = await razorpayClient().payments.fetch(input.razorpay_payment_id);
    if (providerPayment.order_id !== payment.gatewayOrderId || providerPayment.amount !== payment.amountPaise || providerPayment.currency !== payment.currency) throw new AppError("Razorpay payment details do not match this order", 409, "PAYMENT_MISMATCH");
    const captured = providerPayment.captured === true || providerPayment.status === "captured";
    if (captured) await processCapturedPayment({ eventId: `checkout:${providerPayment.id}`, eventType: "checkout.verified", gatewayOrderId: providerPayment.order_id, gatewayPaymentId: providerPayment.id, amount: Number(providerPayment.amount), currency: providerPayment.currency, captured: true, payload: { source: "checkout_verification", paymentId: providerPayment.id } });
    const current = await db.payment.findUniqueOrThrow({ where: { orderId: input.orderId }, select: { status: true } });
    return Response.json({ verified: true, captured: current.status === "CAPTURED", status: current.status, message: current.status === "CAPTURED" ? "Payment successful" : "Payment verified and awaiting capture confirmation." });
  } catch (error) { return errorResponse(error); }
}
