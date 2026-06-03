import "server-only";

export async function createPayPalOrder({ orderId, amount, currency }: { orderId: string; amount: number; currency: string }) {
  if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) {
    throw new Error("PayPal is not configured.");
  }

  return {
    provider: "PAYPAL",
    orderId,
    amount,
    currency,
    status: "requires_provider_setup"
  };
}
