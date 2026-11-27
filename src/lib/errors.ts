import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export class AppError extends Error {
  constructor(message: string, public status = 400, public code = "BAD_REQUEST") { super(message); }
}
function sanitizedPrismaError(error: Prisma.PrismaClientInitializationError | Prisma.PrismaClientKnownRequestError) {
  const redact = (value: string) => value
    .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "postgresql://[redacted]")
    .replace(/(password|passwd|pwd)=([^&\s]+)/gi, "$1=[redacted]");
  return {
    name: error.name,
    code: "code" in error ? error.code : undefined,
    errorCode: "errorCode" in error ? error.errorCode : undefined,
    message: redact(error.message),
    stack: process.env.NODE_ENV === "development" && error.stack ? redact(error.stack) : undefined,
  };
}
export const errorResponse = (error: unknown) => {
  if (error instanceof AppError) return Response.json({ error: error.message, code: error.code }, { status: error.status });
  if (error instanceof ZodError) return Response.json({ error: error.issues[0]?.message ?? "Please check the submitted fields", code: "VALIDATION_ERROR", details: error.issues }, { status: 400 });
  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error("Database initialization failed", sanitizedPrismaError(error));
    return Response.json({ error: "The store database is temporarily unavailable. Check the server database configuration.", code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (process.env.NODE_ENV === "development") console.error("Database request failed", sanitizedPrismaError(error));
    if (error.code === "P2024") return Response.json({ error: "The store database is busy. Please retry shortly.", code: "DATABASE_BUSY" }, { status: 503 });
    if (error.code === "P2002") return Response.json({ error: "A record with this value already exists", code: "CONFLICT" }, { status: 409 });
    if (error.code === "P2025") return Response.json({ error: "The requested record was not found", code: "NOT_FOUND" }, { status: 404 });
  }
  console.error(error);
  return Response.json({ error: "An unexpected error occurred" }, { status: 500 });
};

