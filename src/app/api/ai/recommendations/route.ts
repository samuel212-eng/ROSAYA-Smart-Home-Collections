import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getRecommendations } from "@/services/ai";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json(await getRecommendations(user?.id));
}
