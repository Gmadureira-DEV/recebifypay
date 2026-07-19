import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { DashboardFooter } from "@/components/dashboard/Footer";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Sparkles, Calendar, CreditCard, User, Mail, Clock, Copy, AlertTriangle } from "lucide-react";
import { getSubscriptionDetails, type SubscriptionDetails } from "@/lib/get-subscription-details";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth, type PlanType } from "@/hooks/use-auth";
import { toast } from "sonner";
import { trackInitiateCheckout, trackAddPaymentInfo } from "@/lib/pixel";
import { useServerFn } from "@tanstack/react-start";
import { createCheckoutSession } from "@/lib/create-checkout";
import { cancelSubscription } from "@/lib/cancel-subscription";
import { reactivateSubscription } from "@/lib/reactivate-subscription";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { PLANS } from "@/lib/plans";

export const Route = createFileRoute("/planos")({
  component: PlanosPage,
  head: () => ({ meta: [{ title: "Planos — Recebify Pay" }] }),
});

const plans = PLANS;

const order: Record<PlanType, number> = { starter: 0, pro: 1, business: 2 };

function PlanosPage() {
  const { user, loading, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const startCheckout = useServerFn(createCheckoutSession);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const cancelSub = useServerFn(cancelSubscription);

  const [subDetails, setSubDetails] = useState<SubscriptionDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const getSubDetails = useServerFn(getSubscriptionDetails);

  const [isReactivating, setIsReactivating] = useState(false);
  const reactivateSub = useServerFn(reactivateSubscription);

  useEffect(() => {
    if (isCancelModalOpen) {
      const loadDetails = async () => {
        setIsLoadingDetails(true);
        try {
          const details = await getSubDetails();
          setSubDetails(details);
        } catch (err) {
          console.error("Erro ao carregar detalhes da assinatura:", err);
          toast.error("Não foi possível carregar as informações em tempo real da Stripe.");
        } finally {
          setIsLoadingDetails(false);
        }
      };
      loadDetails();
    }
  }, [isCancelModalOpen, getSubDetails]);

  const copyToClipboard = (text: string) => {
    if (!text || text === "Nenhuma informação encontrada") return;
    navigator.clipboard.writeText(text);
    toast.success("ID da assinatura copiado com sucesso!");
  };

  const formatDate = (isoString: string | null | undefined): string => {
    if (!isoString || isoString === "Nenhuma informação encontrada") {
      return "Nenhuma informação encontrada";
    }
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return "Nenhuma informação encontrada";
      return date.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });
    } catch {
      return "Nenhuma informação encontrada";
    }
  };

  const formatCurrency = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return "Nenhuma informação encontrada";
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL"
    }).format(value);
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 gap-1.5 font-medium px-2.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Ativo
          </Badge>
        );
      case "trialing":
        return (
          <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 gap-1.5 font-medium px-2.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            Período de Teste
          </Badge>
        );
      case "past_due":
        return (
          <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 gap-1.5 font-medium px-2.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
            Pendente / Atrasado
          </Badge>
        );
      case "cancel_at_period_end":
      case "canceled":
        return (
          <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1.5 font-medium px-2.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Cancelamento Agendado
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-muted text-muted-foreground border-muted-foreground/20 gap-1.5 font-medium px-2.5 py-1">
            Nenhuma informação encontrada
          </Badge>
        );
    }
  };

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

  const formattedPeriodEnd = profile?.stripe_current_period_end
    ? new Date(Number(profile.stripe_current_period_end) * 1000).toLocaleDateString('pt-BR')
    : '';

  const handleCancelSubscription = async () => {
    setIsCancelling(true);
    try {
      const result = await cancelSub();
      if (result?.success) {
        toast.success(
          `Assinatura cancelada com sucesso. Você continuará com acesso ao plano ${current === "pro" ? "Pro" : "Business"} até o final do período já pago.`,
          { duration: 8000 }
        );
        setIsCancelModalOpen(false);
        await refreshProfile();
      } else {
        toast.error(result?.message || "Ocorreu um erro ao cancelar a assinatura.");
      }
    } catch (err: any) {
      console.error("[Cancel Client Error]", err);
      toast.error(err.message || "Erro ao cancelar assinatura.");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleReactivateSubscription = async () => {
    setIsReactivating(true);
    toast.loading("Reativando sua assinatura na Stripe...", { id: "reactivate-sub" });
    try {
      const result = await reactivateSub();
      if (result?.success) {
        toast.success("Assinatura reativada com sucesso! Seu faturamento automático foi restabelecido.", { id: "reactivate-sub" });
        await refreshProfile();
      } else {
        toast.error(result?.message || "Ocorreu um erro ao reativar a assinatura.", { id: "reactivate-sub" });
      }
    } catch (err: any) {
      console.error("[Reactivate Client Error]", err);
      toast.error(err.message || "Erro ao reativar assinatura.", { id: "reactivate-sub" });
    } finally {
      setIsReactivating(false);
    }
  };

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
        trackInitiateCheckout({
          plan: planId,
          value: planId === "pro" ? 79 : 199,
          currency: "BRL",
          content_name: `Assinatura Plano ${planId.toUpperCase()}`,
        });
        trackAddPaymentInfo({
          value: planId === "pro" ? 79 : 199,
          currency: "BRL",
          content_name: `Assinatura Plano ${planId.toUpperCase()}`,
        });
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
    <div className="flex min-h-screen w-full" style={{ backgroundColor: "var(--bg-color)", position: "relative" }}>
      <div className="bg-grid"></div>
      <DashboardSidebar />
      <main className="rp-main" style={{ flexGrow: 1, zIndex: 1 }}>
        <div className="page-header">
          <div>
            <h2 style={{ fontSize: "1.45rem", fontWeight: 700 }}>Planos e Assinaturas</h2>
            <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>Escolha o plano ideal para seu negócio e automatize seus recebimentos Pix.</p>
          </div>
        </div>

        <div className="plans-grid animate-fade-up">
          {plans.map((p) => {
            const isCurrent = p.id === current;
            const isUpgrade = order[p.id] > order[current];
            return (
              <Card
                key={p.id}
                className="card"
                style={{
                  background: "white",
                  borderColor: isCurrent ? "var(--primary-color)" : "var(--panel-border)",
                  borderWidth: isCurrent ? 2 : 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: isCurrent ? "var(--shadow-glow)" : "var(--shadow-sm)",
                  position: "relative",
                  padding: 28,
                  borderRadius: "var(--radius-lg)"
                }}
              >
                {isCurrent && (
                  profile?.cancel_at_period_end ? (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white gap-1 hover:bg-amber-600 border-0">
                      Cancelamento agendado
                    </Badge>
                  ) : (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary text-primary-foreground gap-1">
                      <Sparkles className="h-3 w-3" /> Seu plano atual
                    </Badge>
                  )
                )}
                {!isCurrent && p.highlight && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2" variant="secondary">
                    Mais popular
                  </Badge>
                )}
                <div>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, color: isCurrent ? "var(--primary-dark)" : "var(--fg-light)", textTransform: "uppercase" }}>{p.name}</span>
                  <div style={{ margin: "20px 0" }}>
                    <span style={{ fontSize: "2rem", fontWeight: 800 }}>R$ {p.price}</span>
                    <span style={{ fontSize: "0.85rem", color: "var(--fg-light)" }}>/ mês</span>
                  </div>
                  <p style={{ fontSize: "0.82rem", color: "var(--fg-muted)", marginBottom: 20 }}>{p.desc}</p>
                  <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10, fontSize: "0.8rem", color: "var(--fg-muted)", padding: 0 }}>
                    {p.features.map((f) => (
                      <li key={f} style={{ display: "flex", alignItems: "start", gap: 8 }}>
                        <CheckCircle2 style={{ marginTop: 2, height: 16, width: 16, flexShrink: 0, color: "var(--primary-color)" }} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 24 }}>
                  <Button
                    onClick={() => handleSelect(p.id)}
                    disabled={isCurrent}
                    className={`btn ${isUpgrade ? "btn-primary" : "btn-secondary"} btn-sm`}
                    style={{ width: "100%", fontWeight: 700 }}
                  >
                    {isCurrent 
                      ? (profile?.cancel_at_period_end 
                          ? `Ativo até ${formattedPeriodEnd}` 
                          : "Plano atual") 
                      : isUpgrade 
                        ? "Fazer upgrade" 
                        : "Mudar para este plano"}
                  </Button>
                  {isCurrent && current !== "starter" && !profile?.cancel_at_period_end && (
                    <Button
                      onClick={() => setIsCancelModalOpen(true)}
                      variant="ghost"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                      style={{ fontSize: "0.8rem", width: "100%" }}
                    >
                      Cancelar Assinatura
                    </Button>
                  )}
                  {isCurrent && current !== "starter" && profile?.cancel_at_period_end && (
                    <Button
                      onClick={handleReactivateSubscription}
                      disabled={isReactivating}
                      variant="outline"
                      className="border-primary text-primary hover:bg-primary/10 cursor-pointer font-medium"
                      style={{ fontSize: "0.8rem", width: "100%" }}
                    >
                      {isReactivating ? "Reativando..." : "Reativar assinatura"}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        <Dialog open={isCancelModalOpen} onOpenChange={setIsCancelModalOpen}>
          <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
            <DialogHeader className="pb-4 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-destructive/10 text-destructive flex-shrink-0">
                  <AlertTriangle className="h-5.5 w-5.5" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
                    Cancelar Assinatura
                  </DialogTitle>
                  <DialogDescription className="text-sm mt-0.5">
                    Revise as informações de cobrança e os termos de cancelamento antes de prosseguir.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {isLoadingDetails ? (
              <div className="space-y-6 py-4 animate-pulse">
                {/* Section 1: Client Data Skeleton */}
                <div className="space-y-2">
                  <div className="h-4 w-32 bg-primary/10 rounded" />
                  <div className="grid grid-cols-2 gap-4 rounded-xl border p-4 bg-muted/50">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="space-y-2">
                        <div className="h-3 w-16 bg-primary/10 rounded" />
                        <div className="h-4 w-32 bg-primary/10 rounded" />
                      </div>
                    ))}
                  </div>
                </div>
                {/* Section 2: Current Plan Skeleton */}
                <div className="space-y-2">
                  <div className="h-4 w-24 bg-primary/10 rounded" />
                  <div className="rounded-xl border p-4 bg-muted/50 flex items-center justify-between">
                    <div className="space-y-2">
                      <div className="h-5 w-20 bg-primary/10 rounded" />
                      <div className="h-4 w-28 bg-primary/10 rounded" />
                    </div>
                    <div className="h-6 w-16 bg-primary/10 rounded-full" />
                  </div>
                </div>
                {/* Section 3: Billing Info Skeleton */}
                <div className="space-y-2">
                  <div className="h-4 w-36 bg-primary/10 rounded" />
                  <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="rounded-xl border p-3.5 bg-muted/50 space-y-2">
                        <div className="h-3 w-20 bg-primary/10 rounded" />
                        <div className="h-4 w-24 bg-primary/10 rounded" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              (() => {
                const nameVal = subDetails?.userName || profile?.display_name || "Nenhuma informação encontrada";
                const emailVal = subDetails?.userEmail || profile?.email || "Nenhuma informação encontrada";
                const subIdVal = subDetails?.subscriptionId || profile?.stripe_subscription_id || profile?.stripe_test_subscription_id || "Nenhuma informação encontrada";
                const createdAtVal = subDetails?.createdAt && subDetails.createdAt !== "Nenhuma informação encontrada"
                  ? formatDate(subDetails.createdAt)
                  : "Nenhuma informação encontrada";

                const planNameVal = subDetails?.planName || (current === "pro" ? "Pro" : current === "business" ? "Business" : "Starter");
                const monthlyAmountVal = subDetails?.monthlyAmount ?? (current === "pro" ? 79 : current === "business" ? 199 : 0);
                const statusVal = subDetails?.status || (profile?.cancel_at_period_end ? "cancel_at_period_end" : profile?.subscription_status || "active");

                const nextBillingDateVal = subDetails?.nextBillingDate ? formatDate(subDetails.nextBillingDate) : "Nenhuma nova cobrança";
                const currentCycleEndVal = subDetails?.currentCycleEnd ? formatDate(subDetails.currentCycleEnd) : (formattedPeriodEnd || "Nenhuma informação encontrada");
                const remainingDaysVal = subDetails?.remainingDays ?? 0;
                const nextBillingAmountVal = subDetails?.nextBillingAmount ?? 0;

                return (
                  <div className="space-y-5 py-4 text-sm">
                    {/* CLIENT DATA */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Dados do Cliente
                      </h4>
                      <div className="grid grid-cols-2 gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
                        <div className="space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5" /> Nome do usuário
                          </span>
                          <p className="text-sm font-semibold text-foreground truncate">{nameVal}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5" /> Email
                          </span>
                          <p className="text-sm font-semibold text-foreground truncate" title={emailVal}>{emailVal}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <CreditCard className="h-3.5 w-3.5" /> ID da assinatura
                          </span>
                          <div className="flex items-center gap-1.5 group">
                            <p className="text-sm font-mono font-semibold text-foreground truncate max-w-[130px]" title={subIdVal}>{subIdVal}</p>
                            {subIdVal !== "Nenhuma informação encontrada" && (
                              <button
                                type="button"
                                onClick={() => copyToClipboard(subIdVal)}
                                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors opacity-60 group-hover:opacity-100 cursor-pointer"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" /> Data de criação
                          </span>
                          <p className="text-sm font-semibold text-foreground">{createdAtVal}</p>
                        </div>
                      </div>
                    </div>

                    {/* CURRENT PLAN */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Plano Atual
                      </h4>
                      <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center justify-between">
                        <div>
                          <p className="text-base font-bold text-foreground">{planNameVal}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {formatCurrency(monthlyAmountVal)} /mês
                          </p>
                        </div>
                        <div>{renderStatusBadge(statusVal)}</div>
                      </div>
                    </div>

                    {/* BILLING INFO */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Informações de Cobrança
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border bg-card p-3.5 shadow-sm space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> Próxima cobrança
                          </span>
                          <p className="text-sm font-bold text-foreground">
                            {statusVal === "cancel_at_period_end" || statusVal === "canceled" ? "Nenhuma nova cobrança" : nextBillingDateVal}
                          </p>
                        </div>
                        <div className="rounded-xl border bg-card p-3.5 shadow-sm space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" /> Data final do ciclo atual
                          </span>
                          <p className="text-sm font-bold text-foreground">{currentCycleEndVal}</p>
                        </div>
                        <div className="rounded-xl border bg-card p-3.5 shadow-sm space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> Dias restantes
                          </span>
                          <p className="text-sm font-bold text-foreground">
                            {remainingDaysVal > 0 ? `${remainingDaysVal} ${remainingDaysVal === 1 ? 'dia' : 'dias'}` : "0 dias"}
                          </p>
                        </div>
                        <div className="rounded-xl border bg-card p-3.5 shadow-sm space-y-1">
                          <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                            <CreditCard className="h-3.5 w-3.5" /> Valor da próxima cobrança
                          </span>
                          <p className="text-sm font-bold text-foreground">
                            {statusVal === "cancel_at_period_end" || statusVal === "canceled" ? "R$ 0,00" : formatCurrency(nextBillingAmountVal)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* AFTER CANCELLATION */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Após o Cancelamento
                      </h4>
                      <div className="rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 p-4 space-y-2.5">
                        <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                          <span className="flex-shrink-0 text-amber-600 dark:text-amber-500 font-bold">✓</span>
                          <span>Seu acesso continuará ativo até <strong className="font-semibold">{currentCycleEndVal}</strong></span>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                          <span className="flex-shrink-0 text-amber-600 dark:text-amber-500 font-bold">✓</span>
                          <span>Nenhuma nova cobrança será realizada</span>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                          <span className="flex-shrink-0 text-amber-600 dark:text-amber-500 font-bold">✓</span>
                          <span>Após essa data sua conta retornará automaticamente para o plano <strong className="font-semibold">Starter</strong></span>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                          <span className="flex-shrink-0 text-amber-600 dark:text-amber-500 font-bold">✓</span>
                          <span>Seus clientes e histórico permanecerão salvos</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}

            <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t pt-4">
              <Button
                variant="outline"
                onClick={() => setIsCancelModalOpen(false)}
                disabled={isCancelling}
              >
                Voltar
              </Button>
              <Button
                variant="destructive"
                onClick={handleCancelSubscription}
                disabled={isCancelling || isLoadingDetails}
              >
                {isCancelling ? "Cancelando..." : "Confirmar Cancelamento"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DashboardFooter />
      </main>
    </div>
  );
}
