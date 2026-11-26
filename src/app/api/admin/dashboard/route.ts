import { requireUser } from "@/lib/auth";import { dashboardMetrics } from "@/services/dashboard";import { errorResponse } from "@/lib/errors";
export const dynamic="force-dynamic";export async function GET(){try{await requireUser(["ADMIN"]);return Response.json(await dashboardMetrics())}catch(e){return errorResponse(e)}}
