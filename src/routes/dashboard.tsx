import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { DashboardFooter } from "@/components/dashboard/Footer";
import { SimulationBanner } from "@/components/dashboard/SimulationBanner";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard")({
  component: DashboardLayout,
  head: () => ({ meta: [{ title: "Dashboard — Recebify Pay" }] }),
});

function DashboardLayout() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }

    if (profile) {
      const isExpired = (profile.plan === "starter" || !profile.plan) && (
        profile.trial_expiration_date
          ? new Date() > new Date(profile.trial_expiration_date)
          : new Date() > new Date(new Date(profile.created_at).getTime() + 15 * 24 * 60 * 60 * 1000)
      );

      if (isExpired) {
        toast.error("Seu período de teste de 15 dias expirou. Faça o upgrade de seu plano para continuar acessando o sistema.", { id: "trial-expired-toast" });
        navigate({ to: "/planos" });
        return;
      }
    }

    if (typeof window !== "undefined" && window.location.search.includes("checkout=success")) {
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get("session_id");

      if (sessionId) {
        const storageKey = `tracked_checkout_${sessionId}`;
        const hasTracked = sessionStorage.getItem(storageKey);
        
        if (!hasTracked) {
          sessionStorage.setItem(storageKey, "true");

          import("@/lib/pixel").then(({ trackPurchase, trackSubscriptionActivated, trackSubscribe }) => {
            const planName = profile?.plan || "pro";
            const val = planName === "business" ? 199 : 79;
            
            trackPurchase({
              value: val,
              currency: "BRL",
              transaction_id: sessionId,
              plan_name: planName,
              content_name: `Upgrade para ${planName.toUpperCase()}`,
            }, { eventID: sessionId });

            trackSubscriptionActivated({
              plan_name: planName,
              value: val,
              currency: "BRL",
            }, { eventID: sessionId });

            trackSubscribe({
              value: val,
              currency: "BRL",
              content_name: `Assinatura Plano ${planName.toUpperCase()}`,
            }, { eventID: sessionId });
          }).catch(err => {
            console.error("Failed to track client-side checkout purchase:", err);
          });
        }
      }

      refreshProfile().then(() => {
        navigate({ to: "/dashboard", replace: true });
      });

      // Poll profile for 10 seconds (every 2s) to handle Stripe webhook propagation delay
      let attempts = 0;
      const interval = setInterval(async () => {
        attempts++;
        console.log(`[Checkout Sync] Polling profile update... Attempt ${attempts}`);
        const p = await refreshProfile();
        if (p && p.plan && p.plan !== "starter") {
          console.log(`[Checkout Sync] Profile successfully updated to plan: ${p.plan}. Stopping poll.`);
          clearInterval(interval);
        }
        if (attempts >= 5) {
          clearInterval(interval);
        }
      }, 2000);
    }

    // Skip onboarding redirect during admin simulation
    if (typeof window !== "undefined" && localStorage.getItem("admin_view_user_id")) return;
    supabase
      .from("profiles")
      .select("onboarded")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data && data.onboarded === false) navigate({ to: "/onboarding" });
      });
  }, [loading, user, navigate, refreshProfile]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-secondary/30">
        <div className="text-sm text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-secondary/30">
      <DashboardSidebar />
      <main className="flex flex-1 min-w-0 flex-col">
        <SimulationBanner />
        <div className="flex-1">
          <Outlet />
        </div>
        <DashboardFooter />
      </main>
    </div>
  );
}

