import { NextResponse } from "next/server";
import { enabledProviders } from "@/lib/payments/providers";

export const dynamic = "force-dynamic";

/** Lets the checkout UI show only payment methods that can actually complete. */
export async function GET() {
  return NextResponse.json({ providers: enabledProviders() });
}

