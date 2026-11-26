import { AppError } from "./errors";

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) throw new AppError("Missing origin header", 403, "CSRF");
  const parsed = new URL(origin);
  if (parsed.host !== host || !["http:", "https:"].includes(parsed.protocol)) throw new AppError("Cross-site request rejected", 403, "CSRF");
}

