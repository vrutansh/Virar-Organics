import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

type DemoUser = { email: string; password: string; name: string; role: Role };

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export function configuredDemoUsers(): DemoUser[] {
  return [
    { email: required("DEMO_ADMIN_EMAIL").toLowerCase(), password: required("DEMO_ADMIN_PASSWORD"), name: "Demo Admin", role: Role.ADMIN },
    { email: required("DEMO_SALES_EMAIL").toLowerCase(), password: required("DEMO_SALES_PASSWORD"), name: "Demo Sales", role: Role.SALES_EXECUTIVE },
    { email: required("DEMO_CUSTOMER_EMAIL").toLowerCase(), password: required("DEMO_CUSTOMER_PASSWORD"), name: "Demo Customer", role: Role.CUSTOMER },
  ];
}

export async function syncDemoUsers(db: PrismaClient) {
  const configured = configuredDemoUsers();
  if (new Set(configured.map((user) => user.email)).size !== configured.length) throw new Error("Demo account email addresses must be unique");
  const results = [];
  for (const user of configured) {
    const passwordHash = await bcrypt.hash(user.password, 12);
    results.push(await db.user.upsert({
      where: { email: user.email },
      update: { name: user.name, role: user.role, passwordHash },
      create: { name: user.name, email: user.email, role: user.role, passwordHash },
      select: { id: true, name: true, email: true, role: true },
    }));
  }
  return results;
}
