import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const encoder = new TextEncoder();
const DEV_ONLY_SECRET = "rosaya-local-development-secret-do-not-use-in-production";

/**
 * Resolved lazily (not at import time) so `next build` works without secrets,
 * but any real request in production fails closed if the secret is missing or weak.
 */
function signingKey() {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32 || /change-me|replace-with/i.test(secret)) {
      throw new Error("JWT_SECRET must be set to a random value of at least 32 characters in production.");
    }
    return encoder.encode(secret);
  }
  return encoder.encode(secret || DEV_ONLY_SECRET);
}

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
    .sign(signingKey());
}

export async function verifyJwt<T>(token: string) {
  const verified = await jwtVerify(token, signingKey(), { algorithms: ["HS256"] });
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
