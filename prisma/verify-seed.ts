import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { DateTime } from "luxon";

const db = new PrismaClient();
async function main() {
  const day = DateTime.now().setZone("Asia/Kolkata");
  const start = day.startOf("day").toUTC().toJSDate();
  const end = day.endOf("day").toUTC().toJSDate();
  const [users, admins, salesExecutives, customers, categories, products, inStockProducts, outOfStockProducts, leads, orders, followUpsToday] = await Promise.all([
    db.user.count(), db.user.count({ where: { role: "ADMIN" } }), db.user.count({ where: { role: "SALES_EXECUTIVE" } }), db.user.count({ where: { role: "CUSTOMER" } }),
    db.category.count(), db.product.count({ where: { deletedAt: null } }), db.product.count({ where: { deletedAt: null, stock: { gt: 0 } } }),
    db.product.count({ where: { deletedAt: null, stock: 0 } }), db.lead.count(), db.order.count(),
    db.lead.count({ where: { followUpAt: { gte: start, lte: end }, status: { in: ["NEW", "CONTACTED"] } } }),
  ]);
  console.log(JSON.stringify({ users, admins, salesExecutives, customers, categories, products, inStockProducts, outOfStockProducts, leads, orders, followUpsToday }, null, 2));
  if (admins < 1 || salesExecutives < 1 || customers < 1 || categories < 1 || products < 10 || inStockProducts < 1 || outOfStockProducts < 1 || leads < 5 || orders < 3 || followUpsToday < 1) process.exitCode = 1;
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }).finally(() => db.$disconnect());
