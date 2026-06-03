import "server-only";
import Stripe from "stripe";

export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-02-25.clover" })
  : null;

export async function createStripeCheckout({
  orderId,
  amount,
  currency
}: {
  orderId: string;
  amount: number;
  currency: string;
}) {
  if (!stripe) throw new Error("Stripe is not configured.");
  return stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: currency.toLowerCase(),
          product_data: { name: `ROSAYA order ${orderId}` },
          unit_amount: amount
        },
        quantity: 1
      }
    ],
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout/success?order=${orderId}`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout?cancelled=1`,
    metadata: { orderId }
  });
}
