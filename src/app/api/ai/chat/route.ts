import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { message } = (await req.json()) as { message?: string };
  const products = await db.product.findMany({ where: { isActive: true }, take: 5, orderBy: { rating: "desc" } });
  return NextResponse.json({
    reply: `ROSAYA Assistant: I can help with smart home bundles, compatibility, checkout, and delivery. Based on "${message || "your request"}", start with ${products[0]?.name || "our smart home starter bundle"}.`,
    products
  });
}
