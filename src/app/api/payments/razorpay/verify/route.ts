import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError, errorResponse } from "@/lib/errors";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { assertSameOrigin } from "@/lib/security";
import { z } from "zod";

const schema = z.object({ orderId: z.string().min(1), razorpay_order_id: z.string().min(1), razorpay_payment_id: z.string().min(1), razorpay_signature: z.string().min(1) });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(["CUSTOMER"]);
    const input = schema.parse(await request.json());
    const payment = await db.payment.findFirst({ where: { orderId: input.orderId, gatewayOrderId: input.razorpay_order_id, order: { userId: user.id } }, select: { status: true } });
    if (!payment) throw new AppError("Payment order not found", 404, "NOT_FOUND");
    if (!verifyCheckoutSignature(input.razorpay_order_id, input.razorpay_payment_id, input.razorpay_signature)) throw new AppError("Invalid payment signature", 401, "INVALID_SIGNATURE");
    return Response.json({ verified: true, captured: payment.status === "CAPTURED", message: payment.status === "CAPTURED" ? "Payment captured" : "Payment received; capture confirmation is pending from Razorpay." });
  } catch (error) { return errorResponse(error); }
}
