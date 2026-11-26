import { z } from "zod";
export const email = z.string().trim().toLowerCase().email().max(254);
export const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email, password: z.string().min(8).max(72) });
export const loginSchema = z.object({ email, password: z.string().min(1).max(72) });
export const cartItemSchema = z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(1000) });
export const checkoutSchema = z.object({
  requestId: z.string().uuid(), items: z.array(cartItemSchema).min(1).max(50), customerName: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/), address: z.string().trim().min(8).max(300), city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80), pinCode: z.string().regex(/^\d{6}$/), paymentMethod: z.enum(["ONLINE", "COD"]),
});
export const productSchema = z.object({ name: z.string().trim().min(2).max(120), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), description: z.string().trim().min(10).max(2000), pricePaise: z.number().int().min(0), stock: z.number().int().min(0), imageUrl: z.string().trim().min(1).max(500), categoryId: z.string().min(1) });
export const enquirySchema = z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().min(8).max(15), email, product: z.string().trim().min(2).max(120), quantity: z.number().int().min(1).max(100000), message: z.string().trim().min(5).max(2000) });

