import { db } from "@/lib/db";import { errorResponse } from "@/lib/errors";import { assertSameOrigin } from "@/lib/security";import { enquirySchema } from "@/lib/validation";
export async function POST(req:Request){try{assertSameOrigin(req);const x=enquirySchema.parse(await req.json());return Response.json(await db.lead.create({data:x}),{status:201})}catch(e){return errorResponse(e)}}
