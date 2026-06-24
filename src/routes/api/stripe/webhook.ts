import { createFileRoute } from "@tanstack/react-router";
import { stripe } from "@/lib/stripe.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendCapiEvent } from "@/lib/capi.server";

export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get("stripe-signature") ?? "";
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

        if (!signature) return new Response("Missing signature", { status: 400 });
        if (!webhookSecret) return new Response("Webhook secret not configured", { status: 500 });

        try {
          const rawBody = await request.text();
          const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

          switch (event.type) {
            case "checkout.session.completed": {
              const session = event.data.object as any;
              const userId = session.metadata?.userId;
              console.log("WEBHOOK USER ID", userId);
              const plan = session.metadata?.plan || "pro";
              const isTest = !event.livemode;

              // Send Meta CAPI Purchase and SubscriptionActivated events
              try {
                const amount = (session.amount_total || 0) / 100;
                const currency = session.currency?.toUpperCase() || "BRL";
                const baseUrl = request.url
                  ? request.url.split("/api/")[0]
                  : "https://recebifypay.lovable.app";

                // Track standard Purchase event
                sendCapiEvent({
                  eventName: "Purchase",
                  eventID: session.id,
                  userData: {
                    email: session.customer_details?.email || undefined,
                    phone: session.customer_details?.phone || undefined,
                    clientIp: session.metadata?.ip || undefined,
                    userAgent: session.metadata?.userAgent || undefined,
                    fbp: session.metadata?.fbp || undefined,
                    fbc: session.metadata?.fbc || undefined,
                  },
                  customData: {
                    value: amount,
                    currency,
                    transaction_id: session.id,
                    plan_name: plan,
                  },
                  eventSourceUrl: `${baseUrl}/dashboard`,
                });

                // Track custom SubscriptionActivated event
                sendCapiEvent({
                  eventName: "SubscriptionActivated",
                  eventID: session.id,
                  userData: {
                    email: session.customer_details?.email || undefined,
                    phone: session.customer_details?.phone || undefined,
                    clientIp: session.metadata?.ip || undefined,
                    userAgent: session.metadata?.userAgent || undefined,
                    fbp: session.metadata?.fbp || undefined,
                    fbc: session.metadata?.fbc || undefined,
                  },
                  customData: {
                    plan_name: plan,
                    value: amount,
                    currency,
                  },
                  eventSourceUrl: `${baseUrl}/dashboard`,
                });

                // Track standard Subscribe event
                sendCapiEvent({
                  eventName: "Subscribe",
                  eventID: session.id,
                  userData: {
                    email: session.customer_details?.email || undefined,
                    phone: session.customer_details?.phone || undefined,
                    clientIp: session.metadata?.ip || undefined,
                    userAgent: session.metadata?.userAgent || undefined,
                    fbp: session.metadata?.fbp || undefined,
                    fbc: session.metadata?.fbc || undefined,
                  },
                  customData: {
                    plan_name: plan,
                    value: amount,
                    currency,
                  },
                  eventSourceUrl: `${baseUrl}/dashboard`,
                });
              } catch (capiErr) {
                console.error("[Webhook CAPI Error]", capiErr);
              }

              const updateData = isTest
                ? {
                    stripe_test_customer_id: session.customer,
                    stripe_test_subscription_id: session.subscription,
                    subscription_status: "active",
                    plan,
                    current_plan: plan,
                  }
                : {
                    stripe_customer_id: session.customer,
                    stripe_subscription_id: session.subscription,
                    subscription_status: "active",
                    plan,
                    current_plan: plan,
                  };

              if (userId) {
                await supabaseAdmin.from("profiles").update(updateData).eq("user_id", userId);
              }
              break;
            }
            case "customer.subscription.created":
            case "customer.subscription.updated": {
              const subEvent = event.data.object as any;
              // Fetch latest state from Stripe to resolve potential out-of-order delivery
              let sub: any;
              try {
                sub = await stripe.subscriptions.retrieve(subEvent.id);
              } catch (err) {
                console.error(
                  "[Webhook] Failed to retrieve subscription from API, using event payload:",
                  err,
                );
                sub = subEvent;
              }

              const priceId = sub.items?.data?.[0]?.price?.id;
              const isPro =
                priceId === process.env.STRIPE_LIVE_PRICE_ID_PRO ||
                priceId === process.env.STRIPE_TEST_PRICE_ID_PRO ||
                priceId === process.env.STRIPE_PRICE_ID_PRO;

              const isBusiness =
                priceId === process.env.STRIPE_LIVE_PRICE_ID_BUSINESS ||
                priceId === process.env.STRIPE_TEST_PRICE_ID_BUSINESS ||
                priceId === process.env.STRIPE_PRICE_ID_BUSINESS;

              let plan = "starter";
              if (isPro) plan = "pro";
              else if (isBusiness) plan = "business";
              const active = sub.status === "active" || sub.status === "trialing";

              const isTest = !event.livemode;

              const statusToSave = sub.cancel_at_period_end ? "canceled" : sub.status;

              const updateData = isTest
                ? {
                    stripe_test_subscription_id: sub.id,
                    subscription_status: statusToSave,
                    cancel_at_period_end: sub.cancel_at_period_end,
                    stripe_current_period_end: String(sub.current_period_end),
                    plan: active ? plan : "starter",
                    current_plan: active ? plan : "starter",
                  }
                : {
                    stripe_subscription_id: sub.id,
                    subscription_status: statusToSave,
                    cancel_at_period_end: sub.cancel_at_period_end,
                    stripe_current_period_end: String(sub.current_period_end),
                    plan: active ? plan : "starter",
                    current_plan: active ? plan : "starter",
                  };

              console.log("WEBHOOK USER ID", sub.metadata?.userId || sub.customer);
              if (sub.metadata?.userId) {
                await supabaseAdmin
                  .from("profiles")
                  .update(updateData)
                  .eq("user_id", sub.metadata.userId);
              } else {
                if (isTest) {
                  await supabaseAdmin
                    .from("profiles")
                    .update(updateData)
                    .eq("stripe_test_customer_id", sub.customer);
                } else {
                  await supabaseAdmin
                    .from("profiles")
                    .update(updateData)
                    .eq("stripe_customer_id", sub.customer);
                }
              }
              break;
            }
            case "customer.subscription.deleted": {
              const sub = event.data.object as any;
              const isTest = !event.livemode;

              // Validate that the subscription being deleted is the one currently saved in the database
              // to prevent late deletion events from overwriting a newer active subscription (re-subscription)
              const userId = sub.metadata?.userId;
              let shouldClear = false;

              if (userId) {
                const { data: currentProfile } = await supabaseAdmin
                  .from("profiles")
                  .select("stripe_subscription_id, stripe_test_subscription_id")
                  .eq("user_id", userId)
                  .maybeSingle();
                const savedSubId = isTest
                  ? currentProfile?.stripe_test_subscription_id
                  : currentProfile?.stripe_subscription_id;
                if (savedSubId === sub.id) {
                  shouldClear = true;
                }
              } else {
                const customerId = sub.customer;
                const { data: currentProfile } = await supabaseAdmin
                  .from("profiles")
                  .select("stripe_subscription_id, stripe_test_subscription_id, user_id")
                  .eq(isTest ? "stripe_test_customer_id" : "stripe_customer_id", customerId)
                  .maybeSingle();
                const savedSubId = isTest
                  ? currentProfile?.stripe_test_subscription_id
                  : currentProfile?.stripe_subscription_id;
                if (savedSubId === sub.id) {
                  shouldClear = true;
                }
              }

              if (!shouldClear) {
                console.log(
                  `[Webhook sub.deleted] Ignored. Subscription ID ${sub.id} is no longer the active subscription.`,
                );
                break;
              }

              const updateData = isTest
                ? {
                    plan: "starter",
                    current_plan: "starter",
                    subscription_status: "inactive",
                    cancel_at_period_end: false,
                    stripe_test_subscription_id: null,
                    stripe_current_period_end: null,
                  }
                : {
                    plan: "starter",
                    current_plan: "starter",
                    subscription_status: "inactive",
                    cancel_at_period_end: false,
                    stripe_subscription_id: null,
                    stripe_current_period_end: null,
                  };

              console.log(`[Webhook sub.deleted] clearing subscription. Data:`, updateData);

              if (sub.metadata?.userId) {
                await supabaseAdmin
                  .from("profiles")
                  .update(updateData)
                  .eq("user_id", sub.metadata.userId);
              } else {
                if (isTest) {
                  await supabaseAdmin
                    .from("profiles")
                    .update(updateData)
                    .eq("stripe_test_customer_id", sub.customer);
                } else {
                  await supabaseAdmin
                    .from("profiles")
                    .update(updateData)
                    .eq("stripe_customer_id", sub.customer);
                }
              }
              break;
            }
            case "invoice.paid":
            case "invoice.payment_failed": {
              const invoice = event.data.object as any;
              const isTest = !event.livemode;
              const status = event.type === "invoice.paid" ? "active" : "past_due";
              if (invoice.subscription) {
                if (isTest) {
                  await supabaseAdmin
                    .from("profiles")
                    .update({
                      subscription_status: status,
                    })
                    .eq("stripe_test_subscription_id", invoice.subscription);
                } else {
                  await supabaseAdmin
                    .from("profiles")
                    .update({
                      subscription_status: status,
                    })
                    .eq("stripe_subscription_id", invoice.subscription);
                }
              }
              break;
            }
          }

          return new Response(JSON.stringify({ received: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (err: any) {
          return new Response(`Webhook Error: ${err.message}`, { status: 400 });
        }
      },
    },
  },
});
