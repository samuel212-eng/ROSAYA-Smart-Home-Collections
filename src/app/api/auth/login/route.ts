import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { rateLimit, signJwt, validate, verifyPassword } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 20);
  if (limited) return limited;

  const { data, error } = validate(loginSchema, await req.json());
  if (error) return NextResponse.json({ error }, { status: 400 });

  const user = await db.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (!user?.passwordHash || !(await verifyPassword(data.password, user.passwordHash))) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  const token = await signJwt({ sub: user.id, role: user.role });
  (await cookies()).set("rosaya_token", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
}
