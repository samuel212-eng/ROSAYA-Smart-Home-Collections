import "server-only";
import { db } from "@/lib/db";

export async function getRecommendations(userId?: string) {
  const recentlyLoved = await db.product.findMany({
    where: { isActive: true, OR: [{ isBestSeller: true }, { isFeatured: true }] },
    include: { inventory: true, category: true },
    orderBy: [{ rating: "desc" }, { reviewCount: "desc" }],
    take: 8
  });

  return {
    title: userId ? "Picked for your smart home" : "AI-curated smart home picks",
    items: recentlyLoved
  };
}

export async function generateProductDescription(name: string, features: string[]) {
  if (!process.env.OPENAI_API_KEY) {
    return `${name} combines ${features.join(", ")} with premium ROSAYA smart home reliability.`;
  }

  return `${name} is crafted for elegant automation, secure control, and effortless daily living.`;
}

export async function getAnalyticsInsights() {
  const [orders, lowStock] = await Promise.all([
    db.order.count(),
    db.product.findMany({ where: { inventory: { stock: { lte: 10 } } }, include: { inventory: true }, take: 6 })
  ]);

  return [
    orders === 0 ? "No orders yet. Launch an introductory bundle campaign." : "Orders are active. Watch conversion by payment provider.",
    lowStock.length ? `${lowStock.length} products need restocking soon.` : "Inventory is healthy across featured products.",
    "Smart lighting and security bundles should be promoted together for higher basket value."
  ];
}
