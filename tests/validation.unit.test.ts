import { describe, expect, it } from "vitest";
import { checkoutSchema, enquirySchema, indianPhone } from "@/lib/validation";

describe("Indian phone validation", () => {
  it.each(["9876543210", "+91 98765 43210", "(+91) 98765-43210"])("normalizes %s", (phone) => {
    expect(indianPhone.parse(phone)).toBe("+919876543210");
  });

  it.each(["1234567890", "98765", "+1 9876543210"])("rejects %s", (phone) => {
    expect(indianPhone.safeParse(phone).success).toBe(false);
  });
});

describe("checkout contact validation", () => {
  const valid = {
    requestId: "3f5e523a-7d64-4db9-94ac-f836bd52dbd1",
    items: [{ productId: "product-1", quantity: 1 }],
    customerName: "Test Customer",
    phone: "9876543210",
    address: "10 Market Road, Virar West",
    city: "Virar",
    state: "Maharashtra",
    pinCode: "401303",
    paymentMethod: "COD" as const,
  };

  it("normalizes a valid checkout phone", () => {
    expect(checkoutSchema.parse(valid).phone).toBe("+919876543210");
  });

  it("rejects a malformed PIN code", () => {
    expect(checkoutSchema.safeParse({ ...valid, pinCode: "40130" }).success).toBe(false);
  });

  it("applies the same phone rule to enquiries", () => {
    const result = enquirySchema.parse({ name: "Buyer", phone: "9876543210", email: "buyer@example.com", product: "Organic rice", quantity: 25, message: "Please share a wholesale quote." });
    expect(result.phone).toBe("+919876543210");
  });
});
