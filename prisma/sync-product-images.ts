import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { SEEDED_PRODUCT_IMAGES } from "../src/lib/product-images";
const db = new PrismaClient();
async function main() {
  const apply = process.argv.includes("--apply");
  const slugs = Object.keys(SEEDED_PRODUCT_IMAGES) as Array<keyof typeof SEEDED_PRODUCT_IMAGES>;
  const products = await db.product.findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true, name: true, imageUrl: true } });
  const changes = products.flatMap((product) => { const desired = SEEDED_PRODUCT_IMAGES[product.slug as keyof typeof SEEDED_PRODUCT_IMAGES]; return desired && product.imageUrl !== desired ? [{ ...product, desired }] : []; });
  console.table(changes.map(({ id, name, slug, imageUrl, desired }) => ({ id, name, slug, current: imageUrl, desired })));
  console.log(`${apply ? "Applying" : "Dry run:"} ${changes.length} of ${products.length} mapped records require an image update.`);
  if (apply) for (const change of changes) await db.product.update({ where: { id: change.id }, data: { imageUrl: change.desired } });
  if (!apply) console.log("Run npm run db:sync-product-images -- --apply to apply only the listed image changes.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
