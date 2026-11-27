import "dotenv/config";
import { PrismaClient, Role, LeadStatus, OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DateTime } from "luxon";

const db = new PrismaClient();

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required for explicit seeding`);
  return value;
}

async function upsertDemoUser(email: string, password: string, name: string, role: Role) {
  const passwordHash = await bcrypt.hash(password, 12);
  return db.user.upsert({
    where: { email },
    update: { name, role, passwordHash },
    create: { email, name, role, passwordHash },
  });
}

async function main() {
  const admin = await upsertDemoUser(required("DEMO_ADMIN_EMAIL"), required("DEMO_ADMIN_PASSWORD"), "Demo Admin", Role.ADMIN);
  const sales = await upsertDemoUser(required("DEMO_SALES_EMAIL"), required("DEMO_SALES_PASSWORD"), "Demo Sales", Role.SALES_EXECUTIVE);
  const customer = await upsertDemoUser(required("DEMO_CUSTOMER_EMAIL"), required("DEMO_CUSTOMER_PASSWORD"), "Demo Customer", Role.CUSTOMER);

  const categories = await Promise.all([
    ["Grains", "grains"], ["Spices", "spices"], ["Oils", "oils"], ["Sweeteners", "sweeteners"],
  ].map(([name, slug]) => db.category.upsert({ where: { slug }, update: { name }, create: { name, slug } })));
  const categoryIds = Object.fromEntries(categories.map((category) => [category.slug, category.id]));

  const products = [
    ["Organic Brown Rice", "organic-brown-rice", 18900, 25, "grains"],
    ["Stoneground Wheat Flour", "stoneground-wheat-flour", 9500, 40, "grains"],
    ["Little Millet", "little-millet", 16500, 18, "grains"],
    ["Red Rice Poha", "red-rice-poha", 12000, 30, "grains"],
    ["Lakadong Turmeric", "lakadong-turmeric", 21000, 15, "spices"],
    ["Whole Cumin Seeds", "whole-cumin-seeds", 14500, 22, "spices"],
    ["Cold-Pressed Groundnut Oil", "cold-pressed-groundnut-oil", 39500, 12, "oils"],
    ["Cold-Pressed Coconut Oil", "cold-pressed-coconut-oil", 42500, 10, "oils"],
    ["Forest Honey", "forest-honey", 34900, 16, "sweeteners"],
    ["Chemical-Free Jaggery", "chemical-free-jaggery", 13500, 0, "sweeteners"],
  ] as const;

  for (const [name, slug, pricePaise, initialStock, category] of products) {
    const common = {
      name,
      pricePaise,
      description: `Naturally grown ${name.toLowerCase()} sourced from trusted Indian farms. Carefully packed for freshness and everyday cooking.`,
      imageUrl: `/images/products/${slug}.webp`,
      categoryId: categoryIds[category],
      deletedAt: null,
    };
    await db.product.upsert({
      where: { slug },
      update: common,
      create: { ...common, slug, stock: initialStock },
    });
  }

  const todayFollowUp = DateTime.now().setZone("Asia/Kolkata").set({ hour: 11, minute: 0, second: 0, millisecond: 0 }).toUTC().toJSDate();
  const leads = [
    ["Sunrise Café", LeadStatus.NEW, todayFollowUp],
    ["Mehta Caterers", LeadStatus.CONTACTED, null],
    ["Green School", LeadStatus.CONVERTED, null],
    ["Joshi Foods", LeadStatus.LOST, null],
    ["Annapurna Kitchen", LeadStatus.NEW, null],
  ] as const;
  for (let index = 0; index < leads.length; index++) {
    const [name, status, followUpAt] = leads[index];
    const id = `seed-lead-${index + 1}`;
    const data = { name, phone: `90000000${10 + index}`, email: `lead${index + 1}@example.test`, product: products[index][0], quantity: 20 + index * 5, message: "Interested in regular bulk supply.", status, followUpAt };
    await db.lead.upsert({ where: { id }, update: data, create: { id, ...data } });
  }

  const sampleProducts = await db.product.findMany({ where: { stock: { gt: 0 } }, take: 3, orderBy: { slug: "asc" } });
  if (sampleProducts.length < 3) throw new Error("At least three in-stock seeded products are required to seed orders");
  for (let index = 0; index < 3; index++) {
    const id = `seed-order-${index + 1}`;
    const status = [OrderStatus.PENDING, OrderStatus.PAID, OrderStatus.DELIVERED][index];
    const method = index === 0 ? PaymentMethod.ONLINE : PaymentMethod.COD;
    const totalPaise = sampleProducts[index].pricePaise;
    await db.order.upsert({
      where: { id },
      update: {},
      create: {
        id, orderNumber: `VO-SEED-00${index + 1}`, userId: customer.id, status, paymentMethod: method, totalPaise,
        customerName: customer.name, phone: "9876543210", address: "Demo address, Test Road", city: "Virar", state: "Maharashtra", pinCode: "401303",
        checkoutRequestId: `00000000-0000-4000-8000-00000000000${index + 1}`,
        items: { create: { productId: sampleProducts[index].id, productName: sampleProducts[index].name, unitPricePaise: totalPaise, quantity: 1, lineTotalPaise: totalPaise } },
        payment: { create: { method, amountPaise: totalPaise, status: index === 0 ? PaymentStatus.PENDING : PaymentStatus.CAPTURED, capturedAt: index === 0 ? null : new Date() } },
      },
    });
  }

  await db.leadNote.upsert({
    where: { id: "seed-note-1" }, update: {},
    create: { id: "seed-note-1", leadId: "seed-lead-2", authorId: sales.id, content: "Called procurement manager; requested a revised quantity quote." },
  });

  console.log(`Seed complete: demo users ${admin.email}, ${sales.email}, ${customer.email}`);
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }).finally(() => db.$disconnect());
