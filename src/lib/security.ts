import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const encoder = new TextEncoder();
const key = encoder.encode(process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET || "dev-secret-change-me");

const buckets = new Map<string, { count: number; resetAt: number }>();

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function signJwt(payload: Record<string, unknown>) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function verifyJwt<T>(token: string) {
  const verified = await jwtVerify(token, key);
  return verified.payload as T;
}

export function rateLimit(req: NextRequest, limit = 120, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const keyName = `${ip}:${req.nextUrl.pathname}`;
  const bucket = buckets.get(keyName) ?? { count: 0, resetAt: Date.now() + windowMs };

  if (Date.now() > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = Date.now() + windowMs;
  }

  bucket.count += 1;
  buckets.set(keyName, bucket);

  if (bucket.count > limit) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  return null;
}

export function validate<T>(schema: z.Schema<T>, data: unknown) {
  const result = schema.safeParse(data);
  if (!result.success) {
    return { data: null, error: result.error.flatten() };
  }
  return { data: result.data, error: null };
}
