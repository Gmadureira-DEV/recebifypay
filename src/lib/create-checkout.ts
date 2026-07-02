import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { stripe, isStripeTestMode } from "@/lib/stripe.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const VALID_PLANS = ["pro", "business"] as const;

export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      plan: z.enum(VALID_PLANS),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // 1. Fetch current profile details
    const { data: fetchedProfile, error: profileErr } = await supabaseAdmin
      .from("profiles")
      .select("email, stripe_customer_id, stripe_test_customer_id")
      .eq("user_id", userId)
      .maybeSingle();
    let profile = fetchedProfile;

    // If profile does not exist, create a minimal one
    if (!profile) {
      const { error: insertErr } = await supabaseAdmin
        .from('profiles')
        .upsert({
          user_id: userId,
          plan: 'starter',
        }, { onConflict: 'user_id', ignoreDuplicates: true })
        .maybeSingle();

      if (insertErr) {
        console.error('Failed to create profile', insertErr);
        if (insertErr) {
          throw new Error('Profile creation failed');
        }
      }

      // Re-fetch the newly created profile
      const { data: newProfile, error: newErr } = await supabaseAdmin
        .from('profiles')
        .select('email, stripe_customer_id, stripe_test_customer_id')
        .eq('user_id', userId)
        .maybeSingle();

      if (newErr || !newProfile) {
        throw new Error('Profile not found after creation');
      }

      profile = newProfile;
    }

    // Ensure profile is defined before accessing its fields
    if (!profile) return null;
    const email = profile.email ?? '';
    if (!email) {
      throw new Error('Usuário não possui e-mail cadastrado.');
    }

    // Resolve price ID based on selected plan & Stripe mode
    const isTestMode = isStripeTestMode();
    let priceId = '';

    if (data.plan === 'pro') {
      priceId = isTestMode
        ? (process.env.STRIPE_TEST_PRICE_ID_PRO || process.env.STRIPE_PRICE_ID_PRO || '')
        : (process.env.STRIPE_LIVE_PRICE_ID_PRO || process.env.STRIPE_PRICE_ID_PRO || '');
    } else if (data.plan === 'business') {
      priceId = isTestMode
        ? (process.env.STRIPE_TEST_PRICE_ID_BUSINESS || process.env.STRIPE_PRICE_ID_BUSINESS || '')
        : (process.env.STRIPE_LIVE_PRICE_ID_BUSINESS || process.env.STRIPE_PRICE_ID_BUSINESS || '');
    }

    if (!priceId) {
      throw new Error(`O plano '${data.plan}' não possui Price ID configurado.`);
    }

    // 3. Resolve or Create Stripe Customer ID
    if (!profile) return null;
    const isTest = isStripeTestMode();
    const customerIdField = isTest ? 'stripe_test_customer_id' : 'stripe_customer_id';
    let stripeCustomerId = isTest ? profile.stripe_test_customer_id : profile.stripe_customer_id;

    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email,
        metadata: {
          userId,
        },
      });
      stripeCustomerId = customer.id;

      // Update customer ID in Supabase immediately
      const updateData = isTest
        ? { stripe_test_customer_id: stripeCustomerId }
        : { stripe_customer_id: stripeCustomerId };

      const { error: updateErr } = await supabaseAdmin
        .from("profiles")
        .update(updateData)
        .eq("user_id", userId);

      if (updateErr) {
        console.error(`Erro ao salvar stripe customer ID no Supabase:`, updateErr);
      }
    }

    // 4. Determine Dynamic Success & Cancel redirect URLs
    const request = getRequest();
    const cookieHeader = request?.headers?.get("cookie") || "";
    
    const getCookie = (name: string) => {
      const match = cookieHeader.match(new RegExp('(^|; )' + name + '=([^;]*)'));
      return match ? decodeURIComponent(match[2]) : "";
    };

    const fbp = getCookie("_fbp");
    const fbc = getCookie("_fbc");
    const ip = request?.headers?.get("x-forwarded-for")?.split(",")[0].trim() || 
               request?.headers?.get("x-real-ip") || 
               "";
    const userAgent = (request?.headers?.get("user-agent") || "").slice(0, 450);

    const defaultOrigin =
      process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production"
        ? "https://recebifypay.site"
        : "http://localhost:3000";

    const origin =
      request?.headers?.get("origin") ||
      request?.headers?.get("referer") ||
      defaultOrigin;

    const successUrl = `${origin}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/planos?checkout=cancel`;

    // 5. Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: successUrl,
      cancel_url: cancelUrl,
      subscription_data: {
        metadata: {
          userId,
          plan: data.plan,
          fbp,
          fbc,
          ip,
          userAgent,
        },
      },
      metadata: {
        userId,
        plan: data.plan,
        fbp,
        fbc,
        ip,
        userAgent,
      },
    });

    return { url: session.url };
  });
