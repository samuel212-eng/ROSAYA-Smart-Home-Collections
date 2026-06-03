import { NextRequest, NextResponse } from "next/server";
import { searchProducts } from "@/services/search";

export async function GET(req: NextRequest) {
  return NextResponse.json(await searchProducts(req.nextUrl.searchParams));
}
