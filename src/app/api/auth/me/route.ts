import { currentUser } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() { const user = await currentUser(); return Response.json(user ? { name: user.name, email: user.email } : null); }
