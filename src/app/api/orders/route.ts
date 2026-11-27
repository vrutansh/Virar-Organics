import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppError, errorResponse } from "@/lib/errors";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { assertSameOrigin } from "@/lib/security";
import { checkoutSchema } from "@/lib/validation";
import { createOrder } from "@/services/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === "SALES_EXECUTIVE") throw new AppError("You do not have permission", 403, "FORBIDDEN");
    return Response.json(await db.order.findMany({
      where: user.role === "CUSTOMER" ? { userId: user.id } : {},
      select: {
        id: true, orderNumber: true, status: true, paymentMethod: true, totalPaise: true, customerName: true, createdAt: true,
        items: { select: { id: true, productName: true, quantity: true, unitPricePaise: true, lineTotalPaise: true } },
        payment: { select: { status: true, method: true, capturedAt: true } },
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" }, take: 100,
    }));
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireUser(["CUSTOMER"]);
    const input = checkoutSchema.parse(await request.json());
    if (input.paymentMethod === "ONLINE" && !isRazorpayConfigured()) throw new AppError("Online payments are not configured. Choose Cash on Delivery.", 503, "PAYMENTS_NOT_CONFIGURED");
    return Response.json(await createOrder(user.id, input), { status: 201 });
  } catch (error) { return errorResponse(error); }
}
