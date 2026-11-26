export class AppError extends Error {
  constructor(message: string, public status = 400, public code = "BAD_REQUEST") { super(message); }
}
export const errorResponse = (error: unknown) => {
  if (error instanceof AppError) return Response.json({ error: error.message, code: error.code }, { status: error.status });
  console.error(error);
  return Response.json({ error: "An unexpected error occurred" }, { status: 500 });
};

