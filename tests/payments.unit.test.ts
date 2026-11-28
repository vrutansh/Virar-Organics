import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { verifyWebhook } from "@/services/payments";

describe("Razorpay signatures", () => {
  it("accepts valid and rejects invalid webhook signatures", () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test-webhook-secret";
    const body = '{"event":"payment.captured"}';
    const signature = crypto.createHmac("sha256", "test-webhook-secret").update(body).digest("hex");
    expect(verifyWebhook(body, signature)).toBe(true);
    expect(verifyWebhook(body, "0".repeat(64))).toBe(false);
  });
  it("binds a checkout payment to its provider order", () => {
    process.env.RAZORPAY_KEY_SECRET = "test-key-secret";
    const order = "order_test", payment = "pay_test";
    const signature = crypto.createHmac("sha256", "test-key-secret").update(`${order}|${payment}`).digest("hex");
    expect(verifyCheckoutSignature(order, payment, signature)).toBe(true);
    expect(verifyCheckoutSignature("order_other", payment, signature)).toBe(false);
  });
});
