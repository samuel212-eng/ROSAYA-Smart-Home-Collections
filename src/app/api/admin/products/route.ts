import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";
import { validate } from "@/lib/security";
import { adminProductSchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireRole([UserRole.ADMIN, UserRole.MODERATOR]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await db.product.findMany({ include: { inventory: true, category: true, brand: true }, orderBy: { createdAt: "desc" } }));
}

export async function POST(req: NextRequest) {
  const admin = await requireRole([UserRole.ADMIN]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { data, error } = validate(adminProductSchema, await req.json().catch(() => null));
  if (error) return NextResponse.json({ error }, { status: 400 });

  const product = await db.product.create({
    data: {
      name: data.name,
      slug: data.slug || slugify(data.name),
      sku: data.sku,
      description: data.description,
      price: data.price,
      compareAtPrice: data.compareAtPrice ?? null,
      images: data.images,
      colors: data.colors,
      sizes: data.sizes,
      tags: data.tags,
      categoryId: data.categoryId,
      brandId: data.brandId ?? null,
      inventory: { create: { stock: data.stock, lowStockAt: data.lowStockAt } }
    },
    include: { inventory: true }
  });
  return NextResponse.json(product, { status: 201 });
}
