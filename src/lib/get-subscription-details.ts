import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { stripe, isStripeTestMode } from "@/lib/stripe.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export interface SubscriptionDetails {
  userName: string;
  userEmail: string;
  subscriptionId: string;
  createdAt: string; // ISO string or fallback text
  planName: string; // "Starter" | "Pro" | "Business"
  monthlyAmount: number;
  status: string; // "active" | "trialing" | "past_due" | "cancel_at_period_end" | "unknown"
  nextBillingDate: string | null; // ISO string or null
  currentCycleEnd: string | null; // ISO string or null
  remainingDays: number;
  nextBillingAmount: number;
}

export const getSubscriptionDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SubscriptionDetails> => {
    const userId = context.userId;

    // 1. Fetch profile to get Stripe subscription ID, name, email
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("profiles")
      .select("stripe_subscription_id, stripe_test_subscription_id, plan, email, display_name")
      .eq("user_id", userId)
      .maybeSingle();

    if (profileErr || !profile) {
      console.error("[Get Sub Details] Profile fetch error:", profileErr);
      throw new Error("Não foi possível carregar as informações do seu perfil.");
    }

    const isTest = isStripeTestMode();
    const subscriptionId = isTest 
      ? profile.stripe_test_subscription_id 
      : profile.stripe_subscription_id;

    const fallbackData: SubscriptionDetails = {
      userName: profile.display_name || "Nenhuma informação encontrada",
      userEmail: profile.email || "Nenhuma informação encontrada",
      subscriptionId: subscriptionId || "Nenhuma informação encontrada",
      createdAt: "Nenhuma informação encontrada",
      planName: profile.plan ? (profile.plan.charAt(0).toUpperCase() + profile.plan.slice(1)) : "Starter",
      monthlyAmount: 0,
      status: "starter",
      nextBillingDate: null,
      currentCycleEnd: null,
      remainingDays: 0,
      nextBillingAmount: 0,
    };

    if (!subscriptionId) {
      return fallbackData;
    }

    try {
      // 2. Fetch active subscription details from Stripe
      const subscription = (await stripe.subscriptions.retrieve(subscriptionId)) as any;

      const priceId = subscription.items?.data?.[0]?.price?.id;
      const isPro = priceId === process.env.STRIPE_LIVE_PRICE_ID_PRO ||
        priceId === process.env.STRIPE_TEST_PRICE_ID_PRO ||
        priceId === process.env.STRIPE_PRICE_ID_PRO;

      const isBusiness = priceId === process.env.STRIPE_LIVE_PRICE_ID_BUSINESS ||
        priceId === process.env.STRIPE_TEST_PRICE_ID_BUSINESS ||
        priceId === process.env.STRIPE_PRICE_ID_BUSINESS;

      let planName = "Starter";
      if (isPro) planName = "Pro";
      else if (isBusiness) planName = "Business";
      else {
        // Fallback to profile plan
        const pName = profile.plan || "starter";
        planName = pName.charAt(0).toUpperCase() + pName.slice(1);
      }

      // Convert unit_amount to fractional amount
      const monthlyAmount = (subscription.items?.data?.[0]?.price?.unit_amount ?? 0) / 100;

      // Determine current status
      let status = "unknown";
      if (subscription.cancel_at_period_end) {
        status = "cancel_at_period_end";
      } else if (subscription.status === "active") {
        status = "active";
      } else if (subscription.status === "trialing") {
        status = "trialing";
      } else if (subscription.status === "past_due") {
        status = "past_due";
      } else {
        status = subscription.status;
      }

      // Determine next billing date
      // If it cancels at period end, no next billing will happen
      const nextBillingDate = subscription.cancel_at_period_end 
        ? null 
        : subscription.status === "trialing" && subscription.trial_end
          ? new Date(subscription.trial_end * 1000).toISOString()
          : new Date(subscription.current_period_end * 1000).toISOString();

      const currentCycleEnd = subscription.current_period_end 
        ? new Date(subscription.current_period_end * 1000).toISOString()
        : null;

      // Calculate remaining days
      const now = new Date();
      const end = currentCycleEnd ? new Date(currentCycleEnd) : now;
      const diffTime = end.getTime() - now.getTime();
      const remainingDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

      const nextBillingAmount = subscription.cancel_at_period_end ? 0 : monthlyAmount;

      return {
        userName: profile.display_name || "Nenhuma informação encontrada",
        userEmail: profile.email || "Nenhuma informação encontrada",
        subscriptionId: subscription.id,
        createdAt: new Date(subscription.created * 1000).toISOString(),
        planName,
        monthlyAmount,
        status,
        nextBillingDate,
        currentCycleEnd,
        remainingDays,
        nextBillingAmount,
      };
    } catch (err: any) {
      console.error("[Get Sub Details] Stripe API Error, falling back:", err);
      return {
        ...fallbackData,
        // If Stripe returns subscription not found but ID is present, keep the ID
        subscriptionId: subscriptionId
      };
    }
  });
