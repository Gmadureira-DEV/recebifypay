import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { stripe, isStripeTestMode } from "@/lib/stripe.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const reactivateSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;

    // 1. Fetch user's profile to get stripe subscription ID
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("profiles")
      .select("stripe_subscription_id, stripe_test_subscription_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (profileErr || !profile) {
      console.error("[Reactivate Sub] Profile fetch error:", profileErr);
      throw new Error("Não foi possível carregar as informações do seu perfil.");
    }

    const isTest = isStripeTestMode();
    const subscriptionId = isTest 
      ? profile.stripe_test_subscription_id 
      : profile.stripe_subscription_id;

    if (!subscriptionId) {
      throw new Error("Nenhuma assinatura ativa agendada para cancelamento encontrada.");
    }

    console.log(`[Reactivate Sub] Iniciar reativação. Usuário: ${userId}, Subscription ID: ${subscriptionId}, Modo Teste: ${isTest}`);

    // 2. Reactivate subscription on Stripe (cancel_at_period_end = false)
    let stripeResult;
    try {
      stripeResult = await stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: false,
      });
      console.log(`[Reactivate Sub] Stripe reativação realizada:`, {
        id: stripeResult.id,
        status: stripeResult.status,
        cancel_at_period_end: stripeResult.cancel_at_period_end,
        current_period_end: (stripeResult as any).current_period_end,
      });
    } catch (err: any) {
      console.error("[Reactivate Sub] Stripe API Error:", err);
      throw new Error(err.message || "Erro de comunicação com a Stripe.");
    }

    // 3. Update profile in Supabase
    const { data: updateData, error: updateErr } = await supabaseAdmin
      .from("profiles")
      .update({
        subscription_status: "active",
        cancel_at_period_end: false,
        stripe_current_period_end: String((stripeResult as any).current_period_end),
      })
      .eq("user_id", userId)
      .select()
      .maybeSingle();

    if (updateErr || !updateData) {
      console.error("[Reactivate Sub] Supabase update error:", updateErr);
      throw new Error("Assinatura reativada na Stripe, mas falhou ao atualizar o banco de dados local.");
    }

    console.log(`[Reactivate Sub] Sucesso no Supabase. Perfil atualizado:`, {
      user_id: updateData.user_id,
      subscription_status: updateData.subscription_status,
      cancel_at_period_end: updateData.cancel_at_period_end,
    });

    return {
      success: true,
      message: "Assinatura reativada com sucesso.",
    };
  });
