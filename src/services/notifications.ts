import "server-only";
import { db } from "@/lib/db";

export async function queueReceipt({ userId, title, body }: { userId: string; title: string; body: string }) {
  await db.notification.create({ data: { userId, title, body } });
  return {
    email: process.env.EMAIL_PROVIDER_API_KEY ? "queued" : "provider_not_configured",
    sms: process.env.SMS_PROVIDER_API_KEY ? "queued" : "provider_not_configured"
  };
}
