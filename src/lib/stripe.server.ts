import Stripe from "stripe";

if (typeof window !== "undefined") {
  throw new Error("This module can only be imported on the server.");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
