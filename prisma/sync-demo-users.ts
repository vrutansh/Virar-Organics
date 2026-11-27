import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { configuredDemoUsers, syncDemoUsers } from "./demo-users";

const db = new PrismaClient();

async function main() {
  await syncDemoUsers(db);
  const checks = await Promise.all(configuredDemoUsers().map(async (expected) => {
    const stored = await db.user.findUnique({ where: { email: expected.email }, select: { email: true, role: true, passwordHash: true } });
    return { email: expected.email, role: stored?.role, verified: Boolean(stored && stored.role === expected.role && await bcrypt.compare(expected.password, stored.passwordHash)) };
  }));
  if (checks.some((check) => !check.verified)) throw new Error("One or more demo accounts failed verification");
  console.log(JSON.stringify({ synchronized: checks.map(({ email, role, verified }) => ({ email, role, verified })) }, null, 2));
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }).finally(() => db.$disconnect());
