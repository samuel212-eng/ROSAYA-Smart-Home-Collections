import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rankSuggestions } from "@/services/search";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  if (q.length < 2) return NextResponse.json([]);
  const products = await db.product.findMany({ where: { isActive: true }, select: { name: true, tags: true }, take: 80 });
  return NextResponse.json(rankSuggestions(products, q));
}
