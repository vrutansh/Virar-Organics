import { z } from "zod";
export const email = z.string().trim().toLowerCase().email().max(254);
export const indianPhone = z.string().trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .refine((value) => /^(?:\+91)?[6-9]\d{9}$/.test(value), "Enter a valid 10-digit Indian mobile number.")
  .transform((value) => `+91${value.replace(/^\+91/, "")}`);
export const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email, password: z.string().min(8).max(72) });
export const loginSchema = z.object({ email, password: z.string().min(1).max(72) });
export const cartItemSchema = z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(1000) });
export const checkoutSchema = z.object({
  requestId: z.string().uuid(), items: z.array(cartItemSchema).min(1).max(50), customerName: z.string().trim().min(2).max(80),
  phone: indianPhone, address: z.string().trim().min(8, "Enter a complete delivery address.").max(300), city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80), pinCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid six-digit Indian PIN code."), paymentMethod: z.enum(["ONLINE", "COD"]),
});
export const productSchema = z.object({ name: z.string().trim().min(2).max(120), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), description: z.string().trim().min(10).max(2000), pricePaise: z.number().int().min(0), stock: z.number().int().min(0), imageUrl: z.string().trim().min(1).max(1_100_000), categoryId: z.string().min(1) });
export const enquirySchema = z.object({ name: z.string().trim().min(2).max(80), phone: indianPhone, email, product: z.string().trim().min(2).max(120), quantity: z.number().int().min(1).max(100000), message: z.string().trim().min(5).max(2000) });

