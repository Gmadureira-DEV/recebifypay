import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { TrendingUp, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getEffectiveUserId } from "@/lib/tenant";

export const Route = createFileRoute("/dashboard/financeiro")({
  component: FinanceiroPage,
});

type Charge = {
  amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  due_date: string | null;
};

const fmt = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function FinanceiroPage() {
  const { user } = useAuth();
  const userId = getEffectiveUserId(user?.id);
  const [charges, setCharges] = useState<Charge[]>([]);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from("charges")
      .select("amount, status, paid_at, created_at, due_date")
      .eq("user_id", userId)
      .then(({ data }) => setCharges(data ?? []));
  }, [userId]);

  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const paid = charges.filter((c) => c.status === "paid");
    const paidMonth = paid.filter((c) => c.paid_at && new Date(c.paid_at) >= monthStart);
    const overdue = charges.filter((c) => c.status === "overdue");
    const pending = charges.filter((c) => c.status === "pending" || c.status === "sent");
    const sum = (arr: Charge[]) => arr.reduce((s, c) => s + Number(c.amount), 0);
    return {
      totalReceived: sum(paid),
      monthIn: sum(paidMonth),
      overdue: sum(overdue),
      overdueCount: overdue.length,
      pending: sum(pending),
    };
  }, [charges]);

  return (
    <>
      <DashboardHeader title="Financeiro" subtitle="Visão completa do seu fluxo de caixa." />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { l: "Total recebido", v: fmt(stats.totalReceived), c: `${charges.filter((c) => c.status === "paid").length} pagas`, icon: ArrowUpRight, ok: true },
            { l: "Entradas (mês)", v: fmt(stats.monthIn), c: "Cobranças pagas no mês", icon: ArrowUpRight, ok: true },
            { l: "Atrasados", v: fmt(stats.overdue), c: `${stats.overdueCount} cobrança(s)`, icon: ArrowDownRight, ok: false },
            { l: "Pendentes", v: fmt(stats.pending), c: "Aguardando pagamento", icon: TrendingUp, ok: true },
          ].map((s) => (
            <Card key={s.l} className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">{s.l}</p>
                <div className={`grid h-8 w-8 place-items-center rounded-lg ${s.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
                  <s.icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-bold">{s.v}</p>
              <p className={`mt-1 text-xs ${s.ok ? "text-primary" : "text-destructive"}`}>{s.c}</p>
            </Card>
          ))}
        </div>

        <Card className="p-6">
          <h3 className="font-display text-base font-semibold">Histórico mensal</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {charges.length === 0
              ? "Sem cobranças ainda. Os gráficos aparecerão quando você registrar cobranças."
              : "Gráfico detalhado em breve. Use o dashboard principal para o resumo atual."}
          </p>
        </Card>
      </div>
    </>
  );
}
