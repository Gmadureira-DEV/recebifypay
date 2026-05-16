import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Link } from "@tanstack/react-router";
import {
  TrendingUp, TrendingDown, Wallet, Clock, CheckCircle2, AlertCircle, Plus, ArrowUpRight, Zap,
} from "lucide-react";
import { useAuth, type PlanType } from "@/hooks/use-auth";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardHome,
});

const STARTER_LIMIT = 30;
const STARTER_USED = 18;

function DashboardHome() {
  const { user, profile } = useAuth();
  const fullName = profile?.display_name ?? user?.email?.split("@")[0] ?? "por aí";
  const firstName = fullName.split(" ")[0];
  const plan: PlanType = (profile?.plan as PlanType) ?? "starter";

  return (
    <>
      <DashboardHeader
        title={`Olá, ${firstName} 👋`}
        subtitle="Aqui está o resumo da sua operação."
        action={
          <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
            <Plus className="mr-1 h-4 w-4" /> Nova cobrança
          </Button>
        }
      />
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Faturamento do mês" value="R$ 28.420,90" delta="+12,4%" trend="up" icon={Wallet} />
          <Kpi label="Pendentes" value="R$ 4.280,00" delta="8 cobranças" trend="neutral" icon={Clock} />
          <Kpi label="Recebidos" value="R$ 24.140,90" delta="+18,2%" trend="up" icon={CheckCircle2} />
          <Kpi label="Inadimplentes" value="R$ 1.980,00" delta="3 clientes" trend="down" icon={AlertCircle} />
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
                    {STARTER_USED}/{STARTER_LIMIT} cobranças usadas este mês
                  </p>
                  <p className="text-xs text-muted-foreground">Plano Starter · Renova em 12 dias</p>
                </div>
              </div>
              <Button asChild size="sm" className="gradient-primary text-primary-foreground">
                <Link to="/planos">Fazer upgrade <ArrowUpRight className="ml-1 h-3.5 w-3.5" /></Link>
              </Button>
            </div>
            <Progress value={(STARTER_USED / STARTER_LIMIT) * 100} className="mt-4 h-2" />
          </Card>
        )}

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold">Faturamento</h3>
                <p className="text-xs text-muted-foreground">Últimos 14 dias</p>
              </div>
              <div className="flex gap-1.5 text-xs">
                <Badge variant="secondary">14d</Badge>
                <Badge variant="outline">30d</Badge>
                <Badge variant="outline">90d</Badge>
              </div>
            </div>
            <Chart />
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-base font-semibold">Próximos vencimentos</h3>
            <div className="mt-4 space-y-3">
              {upcoming.map((u) => (
                <div key={u.name} className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="gradient-primary text-[10px] font-bold text-primary-foreground">
                      {u.name.split(" ").map(n => n[0]).join("").slice(0,2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.when}</p>
                  </div>
                  <span className="text-sm font-semibold">{u.value}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Atividade recente</h3>
            <Button variant="ghost" size="sm" className="text-xs">
              Ver tudo <ArrowUpRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="pb-2 font-medium">Cliente</th>
                  <th className="pb-2 font-medium">Descrição</th>
                  <th className="pb-2 font-medium">Valor</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Data</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((a, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="bg-muted text-[10px]">{a.name[0]}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{a.name}</span>
                      </div>
                    </td>
                    <td className="py-3 text-muted-foreground">{a.desc}</td>
                    <td className="py-3 font-semibold">{a.value}</td>
                    <td className="py-3"><StatusBadge status={a.status} /></td>
                    <td className="py-3 text-muted-foreground text-xs">{a.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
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

function Chart() {
  const data = [40, 65, 50, 75, 55, 90, 70, 85, 60, 95, 75, 88, 70, 92];
  return (
    <div className="mt-6">
      <div className="flex h-56 items-end gap-2">
        {data.map((h, i) => (
          <div key={i} className="group relative flex flex-1 flex-col items-center">
            <div
              className="w-full rounded-t-md gradient-primary opacity-80 transition-all group-hover:opacity-100"
              style={{ height: `${h}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
        {["1", "3", "5", "7", "9", "11", "14"].map((d) => <span key={d}>{d}/mai</span>)}
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Pago: "bg-primary/15 text-primary border-primary/30",
    Pendente: "bg-warning/15 text-warning-foreground border-warning/30",
    Atrasado: "bg-destructive/15 text-destructive border-destructive/30",
    Enviado: "bg-accent text-accent-foreground border-border",
  };
  return <Badge variant="outline" className={`rounded-full text-[10px] font-medium ${map[status] ?? ""}`}>{status}</Badge>;
}

const upcoming = [
  { name: "Maria Silva", when: "Vence amanhã", value: "R$ 149,90" },
  { name: "Pedro Almeida", when: "Em 2 dias", value: "R$ 320,00" },
  { name: "Juliana Reis", when: "Em 3 dias", value: "R$ 89,00" },
  { name: "Ricardo Lima", when: "Em 5 dias", value: "R$ 540,00" },
];

const activity = [
  { name: "Maria Silva", desc: "Mensalidade Premium", value: "R$ 149,90", status: "Pago", date: "Hoje, 14:32" },
  { name: "João Pereira", desc: "Plano Mensal", value: "R$ 89,00", status: "Pago", date: "Hoje, 11:08" },
  { name: "Ana Costa", desc: "Consultoria", value: "R$ 320,00", status: "Enviado", date: "Hoje, 09:14" },
  { name: "Paulo Mendes", desc: "Mensalidade Básica", value: "R$ 49,90", status: "Atrasado", date: "Ontem" },
  { name: "Lúcia Souza", desc: "Pacote Trimestral", value: "R$ 540,00", status: "Pendente", date: "Ontem" },
];
