import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(message: string, public status = 400, public code = "BAD_REQUEST") { super(message); }
}
export const errorResponse = (error: unknown) => {
  if (error instanceof AppError) return Response.json({ error: error.message, code: error.code }, { status: error.status });
  if (error instanceof ZodError) return Response.json({ error: error.issues[0]?.message ?? "Please check the submitted fields", code: "VALIDATION_ERROR", details: error.issues }, { status: 400 });
  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error("Database initialization failed", error.errorCode ?? "unknown");
    return Response.json({ error: "The store database is temporarily unavailable. Check the server database configuration.", code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return Response.json({ error: "A record with this value already exists", code: "CONFLICT" }, { status: 409 });
    if (error.code === "P2025") return Response.json({ error: "The requested record was not found", code: "NOT_FOUND" }, { status: 404 });
  }
  console.error(error);
  return Response.json({ error: "An unexpected error occurred" }, { status: 500 });
};

