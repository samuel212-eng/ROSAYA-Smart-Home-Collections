import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { validate } from "@/lib/security";
import { reviewSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = validate(reviewSchema, await req.json());
  if (error) return NextResponse.json({ error }, { status: 400 });

  const review = await db.review.upsert({
    where: { productId_userId: { productId: data.productId, userId: user.id } },
    update: { rating: data.rating, title: data.title, body: data.body },
    create: { ...data, userId: user.id }
  });
  return NextResponse.json(review);
}
