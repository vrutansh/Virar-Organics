import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";
import bcrypt from "bcryptjs";
import { configuredDemoUsers } from "./demo-users";

const db = new PrismaClient();
async function main() {
  const day = DateTime.now().setZone("Asia/Kolkata");
  const start = day.startOf("day").toUTC().toJSDate();
  const end = day.endOf("day").toUTC().toJSDate();
  const demoUsers = configuredDemoUsers();
  const [users, admins, salesExecutives, customers, categories, products, inStockProducts, outOfStockProducts, leads, orders, followUpsToday, configuredAccounts, nonSyntheticContacts, qaRecords] = await Promise.all([
    db.user.count(), db.user.count({ where: { role: "ADMIN" } }), db.user.count({ where: { role: "SALES_EXECUTIVE" } }), db.user.count({ where: { role: "CUSTOMER" } }),
    db.category.count(), db.product.count({ where: { deletedAt: null } }), db.product.count({ where: { deletedAt: null, stock: { gt: 0 } } }),
    db.product.count({ where: { deletedAt: null, stock: 0 } }), db.lead.count(), db.order.count(),
    db.lead.count({ where: { followUpAt: { gte: start, lte: end }, status: { in: ["NEW", "CONTACTED"] } } }),
    db.user.findMany({ where: { email: { in: demoUsers.map((user) => user.email) } }, select: { email: true, role: true, passwordHash: true } }),
    db.lead.count({ where: { NOT: { email: { endsWith: "@example.test" } } } }),
    Promise.all([db.lead.count({ where: { id: { startsWith: "seed-lead-" } } }), db.order.count({ where: { id: { startsWith: "seed-order-" } } })]),
  ]);
  const credentialsVerified = (await Promise.all(demoUsers.map(async (expected) => { const actual = configuredAccounts.find((user) => user.email === expected.email); return Boolean(actual && actual.role === expected.role && await bcrypt.compare(expected.password, actual.passwordHash)); }))).every(Boolean);
  console.log(JSON.stringify({ users, admins, salesExecutives, customers, categories, activeProducts: products, inStockProducts, outOfStockProducts, leads, orders, followUpsToday, demoAccountsFound: configuredAccounts.length, demoCredentialsVerified: credentialsVerified, nonSyntheticLeadContactCount: nonSyntheticContacts, knownSeedLeads: qaRecords[0], knownSeedOrders: qaRecords[1] }, null, 2));
  if (admins < 1 || salesExecutives < 1 || customers < 1 || categories < 1 || products < 10 || inStockProducts < 1 || outOfStockProducts < 1 || leads < 5 || orders < 3 || followUpsToday < 1 || !credentialsVerified) process.exitCode = 1;
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }).finally(() => db.$disconnect());
