import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";

export async function GET() {
  const admin = await requireRole([UserRole.ADMIN, UserRole.MODERATOR]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await db.product.findMany({ include: { inventory: true, category: true, brand: true }, orderBy: { createdAt: "desc" } }));
}

export async function POST(req: NextRequest) {
  const admin = await requireRole([UserRole.ADMIN]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const product = await db.product.create({
    data: {
      name: body.name,
      slug: body.slug || slugify(body.name),
      sku: body.sku,
      description: body.description,
      price: Number(body.price),
      compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : null,
      images: body.images || [],
      colors: body.colors || [],
      sizes: body.sizes || [],
      tags: body.tags || [],
      categoryId: body.categoryId,
      brandId: body.brandId,
      inventory: { create: { stock: Number(body.stock || 0), lowStockAt: Number(body.lowStockAt || 10) } }
    },
    include: { inventory: true }
  });
  return NextResponse.json(product, { status: 201 });
}
