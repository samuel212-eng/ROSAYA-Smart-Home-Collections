import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { productQuerySchema } from "@/lib/validation";

export async function searchProducts(raw: URLSearchParams) {
  const query = productQuerySchema.parse(Object.fromEntries(raw));
  const where: Prisma.ProductWhereInput = { isActive: true };

  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { tags: { has: query.q.toLowerCase() } }
    ];
  }
  if (query.category) where.category = { slug: query.category };
  if (query.brand) where.brand = { slug: query.brand };
  if (query.minPrice || query.maxPrice) where.price = { gte: query.minPrice, lte: query.maxPrice };
  if (query.rating) where.rating = { gte: query.rating };
  if (query.inStock) where.inventory = { stock: { gt: 0 } };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    query.sort === "price-asc"
      ? { price: "asc" }
      : query.sort === "price-desc"
        ? { price: "desc" }
        : query.sort === "rating"
          ? { rating: "desc" }
          : query.sort === "newest"
            ? { createdAt: "desc" }
            : { isFeatured: "desc" };

  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      include: { category: true, brand: true, inventory: true },
      orderBy,
      skip: (query.page - 1) * query.limit,
      take: query.limit
    }),
    db.product.count({ where })
  ]);

  return { items, total, page: query.page, pages: Math.ceil(total / query.limit) };
}

export function rankSuggestions(products: Array<{ name: string; tags: string[] }>, term: string) {
  const q = term.toLowerCase();
  return products
    .map((product) => ({
      label: product.name,
      score: product.name.toLowerCase().startsWith(q) ? 3 : product.tags.some((tag) => tag.includes(q)) ? 2 : 1
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}
