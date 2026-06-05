import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { DashboardFooter } from "@/components/dashboard/Footer";
import { SimulationBanner } from "@/components/dashboard/SimulationBanner";
import { useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard")({
  component: DashboardLayout,
  head: () => ({ meta: [{ title: "Dashboard — Recebify Pay" }] }),
});

function DashboardLayout() {
  const { user, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }

    if (typeof window !== "undefined" && window.location.search.includes("checkout=success")) {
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

