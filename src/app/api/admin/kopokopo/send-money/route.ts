import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { validate } from "@/lib/security";
import { kopokopoSendMoneySchema } from "@/lib/validation";
import { sendKopokopoMoney } from "@/services/payments/kopokopo";

export async function POST(req: NextRequest) {
  const admin = await requireRole([UserRole.ADMIN]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = validate(kopokopoSendMoneySchema, await req.json());
  if (error) return NextResponse.json({ error }, { status: 400 });

  const transfer = await sendKopokopoMoney({
    amount: data.amount,
    currency: data.currency,
    sourceIdentifier: data.sourceIdentifier,
    destination: data.destination,
    metadata: data.metadata
  });

  return NextResponse.json({ transfer });
}
