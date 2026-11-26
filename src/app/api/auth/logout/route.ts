import { clearSession } from "@/lib/auth"; import { assertSameOrigin } from "@/lib/security"; import { errorResponse } from "@/lib/errors";
export async function POST(req:Request){try{assertSameOrigin(req);await clearSession();return Response.json({ok:true})}catch(e){return errorResponse(e)}}
