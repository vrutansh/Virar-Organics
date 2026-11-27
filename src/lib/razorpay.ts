import Razorpay from "razorpay";
import crypto from "node:crypto";
import { AppError } from "./errors";
export function isRazorpayConfigured() { return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET); }
export function razorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID, key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new AppError("Online payments are not configured. Please choose Cash on Delivery.", 503, "PAYMENTS_NOT_CONFIGURED");
  return new Razorpay({ key_id, key_secret });
}

export function verifyCheckoutSignature(gatewayOrderId: string, gatewayPaymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${gatewayOrderId}|${gatewayPaymentId}`).digest("hex");
  const left = Buffer.from(expected), right = Buffer.from(signature);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
