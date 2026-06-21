import { createFileRoute, Link } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  TrendingUp, TrendingDown, Wallet, Clock, CheckCircle2, AlertCircle, Plus, ArrowUpRight, Zap,
} from "lucide-react";
import { useAuth, type PlanType } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getEffectiveUserId, resolveEffectiveUserId } from "@/lib/tenant";
import { trackDashboardViewed } from "@/lib/pixel";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardHome,
});

const STARTER_LIMIT = 30;

type Charge = {
  id: string;
  amount: number;
  due_date: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
  client_id: string | null;
  users_clients?: { name: string } | null;
};

const fmt = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

function DashboardHome() {
  const { user, profile } = useAuth();
  const [resolvedUserId, setResolvedUserId] = useState<string | undefined>(undefined);
  
  useEffect(() => {
    trackDashboardViewed();
  }, []);
  const fullName = profile?.display_name ?? user?.email?.split("@")[0] ?? "por aí";
  const firstName = fullName.split(" ")[0];
  const plan: PlanType = (profile?.plan as PlanType) ?? "starter";

  const [charges, setCharges] = useState<Charge[]>([]);

  useEffect(() => {
    if (user?.id) {
      resolveEffectiveUserId(user.id).then((uid) => {
        setResolvedUserId(uid);
      });
    } else {
      setResolvedUserId(undefined);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!resolvedUserId) return;

    const loadDashboardData = async () => {
      try {
        const todayStr = new Date().toISOString().split("T")[0];

        // 1. Auto-update overdue charges in the database
        await supabase
          .from("charges")
          .update({ status: "overdue" })
          .eq("user_id", resolvedUserId)
          .lt("due_date", todayStr)
          .neq("status", "paid")
          .neq("status", "canceled")
          .neq("status", "cancelled")
          .neq("status", "overdue");

        // 2. Fetch the charges
        const { data, error } = await supabase
          .from("charges")
          .select("id, amount, due_date, status, paid_at, created_at, client_id, users_clients(name)")
          .eq("user_id", resolvedUserId)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setCharges((data as unknown as Charge[]) ?? []);
      } catch (err) {
        console.error("Erro ao carregar dados do dashboard:", err);
      }
    };

    loadDashboardData();
  }, [resolvedUserId]);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const in7 = new Date(); in7.setDate(in7.getDate() + 7);

  const paidCharges = charges.filter(c => c.status === "paid");
  const pendingCharges = charges.filter(c => c.status === "pending" || c.status === "sent");
  const overdueCharges = charges.filter(c => c.status === "overdue");
  const cancelledCharges = charges.filter(c => c.status === "cancelled" || c.status === "canceled");

  const upcoming = charges
    .filter(c => c.due_date && (c.status === "pending" || c.status === "sent"))
    .filter(c => {
      const d = new Date(c.due_date! + "T00:00:00");
      return d >= now && d <= in7;
    })
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1))
    .slice(0, 5);
  const recent = charges.slice(0, 5);
  const sum = (arr: Charge[]) => arr.reduce((s, c) => s + Number(c.amount), 0);
  
  const paidSum = sum(paidCharges);
  const pendingSum = sum(pendingCharges);
  const overdueSum = sum(overdueCharges);
  
  const valorRecebido = paidSum;
  const valorPendente = pendingSum + overdueSum;
  
  const totalBase = paidSum + overdueSum + pendingSum;
  const inadimplenciaRate = totalBase > 0 ? (overdueSum / totalBase) * 100 : 0;

  const starterUsed = charges.filter(c => new Date(c.created_at) >= monthStart).length;

  return (
    <>
      <DashboardHeader
        title={`Olá, ${firstName} 👋`}
        subtitle="Aqui está o resumo da sua operação."
        action={
          <Button asChild size="sm" className="gradient-primary text-primary-foreground shadow-soft">
            <Link to="/dashboard/clientes"><Plus className="mr-1 h-4 w-4" /> Novo cliente</Link>
          </Button>
        }
      />
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi 
            label="Valor Recebido (Total)" 
            value={fmt(valorRecebido)} 
            delta={`${paidCharges.length} faturas pagas`} 
            trend="up" 
            icon={TrendingUp} 
          />
          <Kpi 
            label="Valor Pendente (A Receber)" 
            value={fmt(valorPendente)} 
            delta={`${pendingCharges.length + overdueCharges.length} faturas pendentes`} 
            trend="neutral" 
            icon={Wallet} 
          />
          <Kpi 
            label="Taxa de Inadimplência" 
            value={`${inadimplenciaRate.toFixed(1)}%`} 
            delta={`${overdueCharges.length} faturas atrasadas`} 
            trend={inadimplenciaRate > 10 ? "down" : "neutral"} 
            icon={TrendingDown} 
          />
          <Kpi 
            label="Total de Cobranças" 
            value={String(charges.length)} 
            delta={`${paidCharges.length} pagas, ${pendingCharges.length} pend., ${overdueCharges.length} atr., ${cancelledCharges.length} canc.`} 
            trend="neutral" 
            icon={Clock} 
          />
        </div>

        {plan === "starter" && (
          <Card className="p-5 border-primary/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Zap className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    {starterUsed}/{STARTER_LIMIT} cobranças criadas este mês
                  </p>
                  <p className="text-xs text-muted-foreground">Plano Starter</p>
                </div>
              </div>
              <Button asChild size="sm" className="gradient-primary text-primary-foreground">
                <Link to="/planos">Fazer upgrade <ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Link>
              </Button>
            </div>
            <Progress value={Math.min(100, (starterUsed / STARTER_LIMIT) * 100)} className="mt-4 h-2" />
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Próximos vencimentos */}
          <Card className="p-6">
            <h3 className="font-display text-base font-semibold">Próximos vencimentos (7 dias)</h3>
            {upcoming.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Nenhuma cobrança vencendo nos próximos 7 dias.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {upcoming.map((u) => {
                  const name = u.users_clients?.name ?? "Cliente";
                  return (
                    <div key={u.id} className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="gradient-primary text-[10px] font-bold text-primary-foreground">
                          {name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium">{name}</p>
                        <p className="text-xs text-muted-foreground">
                          Vence {new Date(u.due_date! + "T00:00:00").toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                      <span className="text-sm font-semibold">{fmt(Number(u.amount))}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Atividade recente */}
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">Atividade recente</h3>
              <Button asChild variant="ghost" size="sm" className="text-xs">
                <Link to="/dashboard/clientes">Ver todos <ArrowUpRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            </div>
            {recent.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Nenhuma cobrança criada ainda.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                      <th className="pb-2 font-medium">Cliente</th>
                      <th className="pb-2 font-medium">Valor</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium">Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((a) => {
                      const name = a.users_clients?.name ?? "—";
                      return (
                        <tr key={a.id} className="border-b last:border-0">
                          <td className="py-3">
                            <div className="flex items-center gap-2.5">
                              <Avatar className="h-7 w-7">
                                <AvatarFallback className="bg-muted text-[10px]">{name[0]?.toUpperCase() ?? "?"}</AvatarFallback>
                              </Avatar>
                              <span className="font-medium truncate max-w-[120px] inline-block">{name}</span>
                            </div>
                          </td>
                          <td className="py-3 font-semibold">{fmt(Number(a.amount))}</td>
                          <td className="py-3"><StatusBadge status={a.status} /></td>
                          <td className="py-3 text-muted-foreground text-xs">
                            {new Date(a.created_at).toLocaleDateString("pt-BR")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function Kpi({ label, value, delta, trend, icon: Icon }: any) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Clock;
  const color = trend === "up" ? "text-primary" : trend === "down" ? "text-destructive" : "text-muted-foreground";
  return (
    <Card className="p-5 transition-all hover:shadow-elegant">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 font-display text-2xl font-bold">{value}</p>
      <div className={`mt-1 flex items-center gap-1 text-xs ${color}`}>
        <TrendIcon className="h-3 w-3" />
        <span>{delta}</span>
      </div>
    </Card>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const isPaid = status === "Pago" || status === "paid";
  const isPending = status === "Pendente" || status === "pending";
  const isSent = status === "Enviado" || status === "sent";
  const isOverdue = status === "Atrasado" || status === "overdue";
  const isCancelled = status === "Cancelado" || status === "cancelled" || status === "canceled";

  if (isPaid) {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0 font-medium inline-flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Pago
      </Badge>
    );
  }
  if (isPending) {
    return (
      <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 border-0 font-medium inline-flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Pendente
      </Badge>
    );
  }
  if (isSent) {
    return (
      <Badge className="bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 border-0 font-medium inline-flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
        Enviado
      </Badge>
    );
  }
  if (isOverdue) {
    return (
      <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/15 border-0 font-medium inline-flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-destructive animate-pulse" />
        Atrasado
      </Badge>
    );
  }
  if (isCancelled) {
    return (
      <Badge className="bg-slate-500/15 text-slate-700 hover:bg-slate-500/15 border-0 font-medium inline-flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
        Cancelado
      </Badge>
    );
  }
  return <Badge variant="outline" className="rounded-full text-[10px] font-medium">{status}</Badge>;
}

