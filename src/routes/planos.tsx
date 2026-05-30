import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { DashboardFooter } from "@/components/dashboard/Footer";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Sparkles } from "lucide-react";
import { useAuth, type PlanType } from "@/hooks/use-auth";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { createCheckoutSession } from "@/lib/create-checkout";

export const Route = createFileRoute("/planos")({
  component: PlanosPage,
  head: () => ({ meta: [{ title: "Planos — Recebify Pay" }] }),
});

const plans: { id: PlanType; name: string; price: string; desc: string; features: string[]; highlight?: boolean }[] = [
  {
    id: "starter", name: "Starter", price: "0", desc: "Para começar a automatizar.",
    features: ["Até 30 cobranças/mês", "1 conta WhatsApp", "Pix integrado", "IA básica de cobrança"],
  },
  {
    id: "pro", name: "Pro", price: "79", desc: "Para negócios em crescimento.", highlight: true,
    features: ["Cobranças ilimitadas", "3 contas WhatsApp", "Automações avançadas", "IA premium", "Relatórios completos"],
  },
  {
    id: "business", name: "Business", price: "199", desc: "Para times e operações maiores.",
    features: ["Tudo do Pro", "Equipe ilimitada", "API completa", "Suporte prioritário", "Gerente dedicado"],
  },
];

const order: Record<PlanType, number> = { starter: 0, pro: 1, business: 2 };

function PlanosPage() {
  const { user, loading, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-secondary/30">
        <div className="text-sm text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  const current: PlanType = (profile?.plan as PlanType) ?? "starter";

  const startCheckout = useServerFn(createCheckoutSession);

  const handleSelect = async (planId: PlanType) => {
    if (planId === current) return;

    if (planId === "starter") {
      toast.info(
        "Para retornar ao plano Starter (gratuito), por favor gerencie ou cancele sua assinatura ativa no painel da Stripe.",
        { duration: 6000 }
      );
      return;
    }

    try {
      toast.loading("Redirecionando para o checkout seguro da Stripe...", { id: "stripe-checkout" });
      const res = await startCheckout({ data: { plan: planId } });
      if (res?.url) {
        window.location.href = res.url;
      } else {
        toast.error("Não foi possível obter a URL do checkout.", { id: "stripe-checkout" });
      }
    } catch (err: any) {
      console.error("[Checkout Redirect Error]", err);
      toast.error(err.message || "Falha ao gerar checkout da Stripe.", { id: "stripe-checkout" });
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-secondary/30">
      <DashboardSidebar />
      <main className="flex flex-1 min-w-0 flex-col">
        <div className="flex-1">
          <DashboardHeader title="Planos" subtitle="Escolha o plano ideal para seu negócio." />
          <div className="p-4 sm:p-6 lg:p-8">
            <div className="grid gap-5 lg:grid-cols-3">
              {plans.map((p) => {
                const isCurrent = p.id === current;
                const isUpgrade = order[p.id] > order[current];
                return (
                  <Card
                    key={p.id}
                    className={`relative flex flex-col p-7 ${
                      isCurrent
                        ? "border-primary shadow-elegant ring-2 ring-primary"
                        : p.highlight
                        ? "border-primary/40 shadow-elegant"
                        : ""
                    }`}
                  >
                    {isCurrent && (
                      <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary text-primary-foreground gap-1">
                        <Sparkles className="h-3 w-3" /> Seu plano atual
                      </Badge>
                    )}
                    {!isCurrent && p.highlight && (
                      <Badge className="absolute -top-3 left-1/2 -translate-x-1/2" variant="secondary">
                        Mais popular
                      </Badge>
                    )}
                    <h3 className="font-display text-lg font-semibold">{p.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{p.desc}</p>
                    <div className="mt-5">
                      <span className="font-display text-4xl font-bold">R$ {p.price}</span>
                      <span className="text-sm text-muted-foreground">/mês</span>
                    </div>
                    <ul className="mt-6 flex-1 space-y-2.5">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      onClick={() => handleSelect(p.id)}
                      disabled={isCurrent}
                      className={`mt-7 ${isUpgrade ? "gradient-primary text-primary-foreground" : ""}`}
                      variant={isCurrent ? "outline" : isUpgrade ? "default" : "outline"}
                    >
                      {isCurrent ? "Plano atual" : isUpgrade ? "Fazer upgrade" : "Mudar para este plano"}
                    </Button>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
        <DashboardFooter />
      </main>
    </div>
  );
}
