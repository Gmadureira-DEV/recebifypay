import Stripe from "stripe";

if (typeof window !== "undefined") {
  throw new Error("This module can only be imported on the server.");
}

let _stripe: Stripe | undefined;
let _isTestMode = true;

export function getStripeInstance(): Stripe {
  if (!_stripe) {
    const isProd = process.env.NODE_ENV === "production";

    // Choose the key based on environment
    const key = isProd
      ? (process.env.STRIPE_LIVE_SECRET_KEY || process.env.STRIPE_SECRET_KEY)
      : (process.env.STRIPE_TEST_SECRET_KEY || process.env.STRIPE_SECRET_KEY);

    if (!key) {
      throw new Error("Stripe secret key is not defined in the environment variables (checked STRIPE_LIVE_SECRET_KEY, STRIPE_TEST_SECRET_KEY, STRIPE_SECRET_KEY).");
    }

    if (!key.startsWith("sk_test_") && !key.startsWith("sk_live_")) {
      throw new Error(
        `Invalid Stripe API Key format: "${key.slice(0, 10)}...". ` +
        `Stripe secret keys must start with "sk_test_" (for development) or "sk_live_" (for production). ` +
        `Please ensure you replaced placeholder values in your .env / .env.local file with your actual keys from the Stripe Dashboard.`
      );
    }

    if (!isProd && key.startsWith("sk_live_")) {
      console.warn("WARNING: Stripe is running in development mode but using a live Stripe key (sk_live_).");
    }

    _stripe = new Stripe(key);
    _isTestMode = key.startsWith("sk_test_");
  }
  return _stripe;
}

export function isStripeTestMode(): boolean {
  getStripeInstance();
  return _isTestMode;
}

export const stripe = new Proxy({} as Stripe, {
  get(_, prop, receiver) {
    const instance = getStripeInstance();
    return Reflect.get(instance, prop, receiver);
  },
});
