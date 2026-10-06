/**
 * Single source of truth for which payment providers can actually take money.
 * A provider is only offered at checkout when it is fully configured AND fully implemented.
 */
export type CheckoutProvider = "MPESA" | "KOPOKOPO" | "STRIPE" | "PAYPAL";

const REQUIRED_ENV: Record<CheckoutProvider, string[] | null> = {
  MPESA: ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_BUSINESS_SHORT_CODE", "MPESA_PASS_KEY", "MPESA_CALLBACK_URL"],
  KOPOKOPO: ["KOPOKOPO_CLIENT_ID", "KOPOKOPO_CLIENT_SECRET", "KOPOKOPO_API_KEY", "KOPOKOPO_TILL_NUMBER", "KOPOKOPO_CALLBACK_URL"],
  STRIPE: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "NEXT_PUBLIC_SITE_URL"],
  // PayPal capture + webhook handling is not implemented yet. Never offer it.
  PAYPAL: null
};

export function isProviderEnabled(provider: CheckoutProvider, env: Record<string, string | undefined> = process.env) {
  const required = REQUIRED_ENV[provider];
  if (!required) return false;
  return required.every((key) => Boolean(env[key]));
}

export function enabledProviders(env: Record<string, string | undefined> = process.env): CheckoutProvider[] {
  return (Object.keys(REQUIRED_ENV) as CheckoutProvider[]).filter((provider) => isProviderEnabled(provider, env));
}

