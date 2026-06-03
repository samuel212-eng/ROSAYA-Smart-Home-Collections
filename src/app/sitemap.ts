import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const staticPages = ["", "shop", "categories", "about", "contact", "faq", "privacy", "terms"];
  let products: Array<{ slug: string; updatedAt: Date }> = [];
  if (process.env.DATABASE_URL) {
    try {
      products = await db.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } });
    } catch {
      products = [];
    }
  }
  return [
    ...staticPages.map((page) => ({ url: `${site}/${page}`, lastModified: new Date() })),
    ...products.map((product) => ({ url: `${site}/product/${product.slug}`, lastModified: product.updatedAt }))
  ];
}
