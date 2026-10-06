import { NextRequest, NextResponse } from "next/server";
import { safeEqual } from "@/lib/payments/verification";
import { releaseExpiredReservations } from "@/services/payments/fulfilment";

/**
 * Releases stock held by unpaid orders older than RESERVATION_TTL_MINUTES (default 30).
 * Call every 5–10 minutes from a scheduler (Vercel Cron, GitHub Actions, cron-job.org) with:
 *   Authorization: Bearer <CRON_SECRET>
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const provided = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !safeEqual(provided, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await releaseExpiredReservations();
  return NextResponse.json(result);
}

