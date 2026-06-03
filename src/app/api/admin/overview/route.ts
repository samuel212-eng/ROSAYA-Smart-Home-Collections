import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { adminOverview } from "@/services/analytics";
import { getAnalyticsInsights } from "@/services/ai";

export async function GET() {
  const admin = await requireRole([UserRole.ADMIN, UserRole.MODERATOR]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json({ overview: await adminOverview(), insights: await getAnalyticsInsights() });
}
