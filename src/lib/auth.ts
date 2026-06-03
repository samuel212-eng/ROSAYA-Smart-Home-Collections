import "server-only";
import { UserRole } from "@prisma/client";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { verifyJwt } from "@/lib/security";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get("rosaya_token")?.value;
  if (!token) return null;

  try {
    const payload = await verifyJwt<{ sub: string }>(token);
    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true }
    });
    return user;
  } catch {
    return null;
  }
}

export async function requireRole(roles: UserRole[]) {
  const user = await getSessionUser();
  if (!user || !roles.includes(user.role)) return null;
  return user;
}
