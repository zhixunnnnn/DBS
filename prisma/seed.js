const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // Make sure these product IDs exist
  const rows = [
    // Product 1 tiers: Buy ≥3 -> 10%, Buy ≥5 -> 15%
    {
      productId: 1,
      minQty: "3.00",
      percentOff: "10.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },
    {
      productId: 1,
      minQty: "5.00",
      percentOff: "15.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },

    // Product 2 tier: Buy ≥2 -> 5%
    {
      productId: 2,
      minQty: "2.00",
      percentOff: "5.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },

    // Product 3 tiers: Buy ≥3 -> 8%, Buy ≥6 -> 12%
    {
      productId: 3,
      minQty: "3.00",
      percentOff: "8.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },
    {
      productId: 3,
      minQty: "6.00",
      percentOff: "12.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },
  ];

  await prisma.product_discount_tier.createMany({
    data: rows,
    skipDuplicates: true,
  });
  console.log("Seeded product_discount_tier.");

  // --- Cart value discount tiers (Spend ≥ X -> Y% off) ---
  // NOTE: If you run seeds repeatedly in dev, consider clearing the table first
  // with `await prisma.cart_value_discount.deleteMany({});` or add a UNIQUE
  // constraint to avoid duplicates (e.g. on minCartTotal).
  const cartValueRows = [
    {
      minCartTotal: "100.00",
      percentOff: "5.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },
    {
      minCartTotal: "250.00",
      percentOff: "8.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },
    {
      minCartTotal: "500.00",
      percentOff: "12.00",
      startsAt: new Date(),
      endsAt: null,
      isActive: true,
    },
  ];

  await prisma.cart_value_discount.createMany({
    data: cartValueRows,
    // skipDuplicates only works when a unique index exists. If you add
    // @@unique([minCartTotal]) in the model, this will prevent duplicates.
    skipDuplicates: true,
  });
  console.log("Seeded cart_value_discount.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
