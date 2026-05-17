import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: "electronics" },
      update: {},
      create: { name: "Electronics", slug: "electronics" },
    }),
    prisma.category.upsert({
      where: { slug: "clothing" },
      update: {},
      create: { name: "Clothing", slug: "clothing" },
    }),
    prisma.category.upsert({
      where: { slug: "books" },
      update: {},
      create: { name: "Books", slug: "books" },
    }),
    prisma.category.upsert({
      where: { slug: "home-garden" },
      update: {},
      create: { name: "Home & Garden", slug: "home-garden" },
    }),
  ]);

  console.log(`✅ Created ${categories.length} categories`);

  // Admin user
  const adminPassword = await bcrypt.hash("admin123456", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@store.com" },
    update: {},
    create: {
      email: "admin@store.com",
      name: "Store Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  console.log(`✅ Admin user: ${admin.email} / admin123456`);

  // Sample customer
  const customerPassword = await bcrypt.hash("customer123", 12);
  const customer = await prisma.user.upsert({
    where: { email: "customer@example.com" },
    update: {},
    create: {
      email: "customer@example.com",
      name: "Jane Doe",
      passwordHash: customerPassword,
      role: "CUSTOMER",
    },
  });

  console.log(`✅ Customer: ${customer.email} / customer123`);

  // Sample products
  const [electronics, clothing, books] = categories;

  const products = await Promise.all([
    prisma.product.upsert({
      where: { id: "prod_001" },
      update: {},
      create: {
        id: "prod_001",
        name: "Wireless Noise-Cancelling Headphones",
        description:
          "Premium over-ear headphones with 30-hour battery life, active noise cancellation, and crystal-clear sound. Perfect for work, travel, or music.",
        price: 199.99,
        stockQty: 45,
        categoryId: electronics.id,
        images: [
          "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
        ],
      },
    }),
    prisma.product.upsert({
      where: { id: "prod_002" },
      update: {},
      create: {
        id: "prod_002",
        name: "Mechanical Keyboard — TKL",
        description:
          "Tenkeyless mechanical keyboard with Cherry MX switches, RGB backlighting, and a compact, sturdy aluminium frame.",
        price: 129.95,
        stockQty: 30,
        categoryId: electronics.id,
        images: [
          "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80",
        ],
      },
    }),
    prisma.product.upsert({
      where: { id: "prod_003" },
      update: {},
      create: {
        id: "prod_003",
        name: "Classic Cotton T-Shirt",
        description:
          "100% organic cotton t-shirt. Relaxed fit, pre-washed, available in multiple sizes. A wardrobe essential that never goes out of style.",
        price: 29.99,
        stockQty: 120,
        categoryId: clothing.id,
        images: [
          "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80",
        ],
      },
    }),
    prisma.product.upsert({
      where: { id: "prod_004" },
      update: {},
      create: {
        id: "prod_004",
        name: "The Pragmatic Programmer",
        description:
          "A classic software development book covering best practices, career tips, and philosophies every developer should know.",
        price: 49.95,
        stockQty: 60,
        categoryId: books.id,
        images: [
          "https://images.unsplash.com/photo-1589998059171-988d887df646?w=600&q=80",
        ],
      },
    }),
    prisma.product.upsert({
      where: { id: "prod_005" },
      update: {},
      create: {
        id: "prod_005",
        name: "Slim-Fit Chino Pants",
        description:
          "Versatile slim-fit chinos in stretch cotton blend. Great for the office or casual outings. Machine washable.",
        price: 59.99,
        stockQty: 3,
        categoryId: clothing.id,
        images: [
          "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600&q=80",
        ],
      },
    }),
    prisma.product.upsert({
      where: { id: "prod_006" },
      update: {},
      create: {
        id: "prod_006",
        name: "USB-C Docking Station",
        description:
          "12-in-1 USB-C hub with 4K HDMI, 100W PD, SD card reader, Ethernet, and multiple USB-A/C ports. Works with MacBook and Windows laptops.",
        price: 89.99,
        stockQty: 0,
        categoryId: electronics.id,
        images: [
          "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600&q=80",
        ],
      },
    }),
  ]);

  console.log(`✅ Created ${products.length} products`);
  console.log("\n🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
