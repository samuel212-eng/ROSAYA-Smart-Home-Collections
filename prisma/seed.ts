import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const smartHome = await prisma.category.upsert({
    where: { slug: "smart-home" },
    update: {},
    create: {
      name: "Smart Home",
      slug: "smart-home",
      description: "Premium connected home devices for secure, automated, beautiful living."
    }
  });

  const brand = await prisma.brand.upsert({
    where: { slug: "rosaya" },
    update: {},
    create: { name: "ROSAYA", slug: "rosaya" }
  });

  const products = [
    ["ROSAYA Home Hub Max", "rosaya-home-hub-max", "RSA-HUB-MAX", 15470, 19370, ["automation", "hub", "voice"], 42],
    ["AuraColor Smart Bulbs 4-Pack", "auracolor-smart-bulbs", "RSA-BULB-4", 8320, 10270, ["lighting", "energy"], 120],
    ["ViewGuard Doorbell Camera", "viewguard-doorbell-camera", "RSA-DOOR-CAM", 21970, 28470, ["security", "camera"], 36],
    ["KeyFree Smart Lock Pro", "keyfree-smart-lock-pro", "RSA-LOCK-PRO", 29770, 33670, ["security", "door"], 20],
    ["BreezeIQ Smart Thermostat", "breezeiq-smart-thermostat", "RSA-THERMO", 24440, 31070, ["climate", "energy"], 30],
    ["CinemaSync Smart Soundbar", "cinemasync-smart-soundbar", "RSA-SOUND", 38870, 45370, ["entertainment", "audio"], 16]
  ] as const;

  for (const [name, slug, sku, price, compareAtPrice, tags, stock] of products) {
    const product = await prisma.product.upsert({
      where: { slug },
      update: {},
      create: {
        name,
        slug,
        sku,
        price,
        compareAtPrice,
        tags: [...tags],
        colors: ["Graphite", "Pearl"],
        sizes: [],
        images: ["https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=1200&q=80"],
        description: `${name} brings premium smart home control, seamless automation, and trusted ROSAYA quality to modern homes.`,
        aiDescription: `AI-enhanced product copy for ${name}: premium, secure, energy-aware, and built for daily convenience.`,
        categoryId: smartHome.id,
        brandId: brand.id,
        isFeatured: true,
        isBestSeller: price < 25000,
        isNewArrival: true,
        rating: 4.8,
        reviewCount: 128
      }
    });

    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: { stock },
      create: { productId: product.id, stock, lowStockAt: 10, warehouse: "Nairobi Fulfillment Center" }
    });
  }

  await prisma.user.upsert({
    where: { email: "admin@rosaya.local" },
    update: {},
    create: {
      name: "ROSAYA Admin",
      email: "admin@rosaya.local",
      role: UserRole.ADMIN,
      passwordHash: await bcrypt.hash("AdminPass123", 12)
    }
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });
