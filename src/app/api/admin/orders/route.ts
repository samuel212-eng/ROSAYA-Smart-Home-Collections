import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const admin = await requireRole([UserRole.ADMIN, UserRole.MODERATOR]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await db.order.findMany({ include: { items: true, payments: true, delivery: true, user: true }, orderBy: { createdAt: "desc" } }));
}
