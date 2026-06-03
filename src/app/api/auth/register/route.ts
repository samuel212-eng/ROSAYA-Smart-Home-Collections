import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { hashPassword, rateLimit, signJwt, validate } from "@/lib/security";
import { registerSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 15);
  if (limited) return limited;

  const { data, error } = validate(registerSchema, await req.json());
  if (error) return NextResponse.json({ error }, { status: 400 });

  const exists = await db.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (exists) return NextResponse.json({ error: "Email already exists." }, { status: 409 });

  const user = await db.user.create({
    data: {
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash: await hashPassword(data.password)
    },
    select: { id: true, email: true, name: true, role: true }
  });

  const token = await signJwt({ sub: user.id, role: user.role });
  (await cookies()).set("rosaya_token", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  return NextResponse.json({ user }, { status: 201 });
}
