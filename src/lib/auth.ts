import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { Role } from "@prisma/client";
import { db } from "./db";
import { AppError } from "./errors";
import { cache } from "react";

const COOKIE = "virar_session";
const key = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters");
  return new TextEncoder().encode(secret);
};

export async function createSession(userId: string) {
  const token = await new SignJWT({ userId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 604800 });
}
export async function clearSession() { (await cookies()).delete(COOKIE); }
export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return await db.user.findUnique({ where: { id: String(payload.userId) }, select: { id: true, name: true, email: true, role: true } });
  } catch { return null; }
});
export async function requireUser(roles?: Role[]) {
  const user = await currentUser();
  if (!user) throw new AppError("Authentication required", 401, "UNAUTHENTICATED");
  if (roles && !roles.includes(user.role)) throw new AppError("You do not have permission", 403, "FORBIDDEN");
  return user;
}

