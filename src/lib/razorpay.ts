import Razorpay from "razorpay";
import { AppError } from "./errors";
export function razorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID, key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new AppError("Online payments are not configured. Please choose Cash on Delivery.", 503, "PAYMENTS_NOT_CONFIGURED");
  return new Razorpay({ key_id, key_secret });
}
