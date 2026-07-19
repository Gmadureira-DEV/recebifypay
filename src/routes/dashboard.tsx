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
  validateSearch: (search: Record<string, unknown>): { checkout?: string; session_id?: string } => {
    return {
      checkout: typeof search.checkout === "string" ? search.checkout : undefined,
      session_id: typeof search.session_id === "string" ? search.session_id : undefined,
    };
  },
});

function DashboardLayout() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const { checkout, session_id } = Route.useSearch();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }

    // If user is logged in but profile is null (new user or profile not yet created),
    // redirect to onboarding to let the user complete their registration
    if (!profile) {
      // Skip admin simulation
      if (typeof window !== "undefined" && localStorage.getItem("admin_view_user_id")) return;
      navigate({ to: "/onboarding" });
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

    if (checkout === "success" && session_id) {
      const storageKey = `tracked_checkout_${session_id}`;
      const hasTracked = sessionStorage.getItem(storageKey);
      
      if (!hasTracked) {
        sessionStorage.setItem(storageKey, "true");

        import("@/lib/pixel").then(({ trackPurchase, trackSubscriptionActivated, trackSubscribe }) => {
          const planName = profile?.plan || "pro";
          const val = planName === "business" ? 199 : 79;
          
          trackPurchase({
            value: val,
            currency: "BRL",
            transaction_id: session_id,
            plan_name: planName,
            content_name: `Upgrade para ${planName.toUpperCase()}`,
          }, { eventID: session_id });

          trackSubscriptionActivated({
            plan_name: planName,
            value: val,
            currency: "BRL",
          }, { eventID: session_id });

          trackSubscribe({
            value: val,
            currency: "BRL",
            content_name: `Assinatura Plano ${planName.toUpperCase()}`,
          }, { eventID: session_id });
        }).catch(err => {
          console.error("Failed to track client-side checkout purchase:", err);
        });
      }

      refreshProfile().then(() => {
        navigate({ to: "/dashboard", replace: true, search: {} });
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
    if (profile && profile.onboarded === false) {
      navigate({ to: "/onboarding" });
    }
  }, [loading, user, profile, navigate, checkout, session_id]);

  if (loading || !user || !profile) {
    return (
      <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", backgroundColor: "var(--bg-color)" }}>
        <div style={{ fontSize: "0.875rem", color: "var(--fg-muted)" }}>Carregando...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0 }}>
        <SimulationBanner />
        <Outlet />
        <DashboardFooter />
      </div>
    </div>
  );
}

