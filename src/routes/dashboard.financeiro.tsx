import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { TrendingUp, ArrowDownRight, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/dashboard/financeiro")({
  component: FinanceiroPage,
});

const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul"];
const incoming = [12, 18, 22, 28, 35, 42, 48];
const projected = [14, 20, 25, 32, 40, 48, 55];

function FinanceiroPage() {
  return (
    <>
      <DashboardHeader title="Financeiro" subtitle="Visão completa do seu fluxo de caixa." />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { l: "Total recebido", v: "R$ 142.380", c: "+24%", icon: ArrowUpRight, ok: true },
            { l: "Entradas (mês)", v: "R$ 28.420", c: "+12%", icon: ArrowUpRight, ok: true },
            { l: "Atrasados", v: "R$ 1.980", c: "3 clientes", icon: ArrowDownRight, ok: false },
            { l: "Projeção mensal", v: "R$ 38.500", c: "+35% vs mês passado", icon: TrendingUp, ok: true },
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
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold">Receita vs Projeção</h3>
              <p className="text-xs text-muted-foreground">Últimos 7 meses</p>
            </div>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded gradient-primary" /> Realizado</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-primary/20" /> Projetado</span>
            </div>
          </div>
          <div className="mt-8 flex h-64 items-end gap-3">
            {months.map((m, i) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full items-end gap-1" style={{ height: "100%" }}>
                  <div className="flex-1 rounded-t-md gradient-primary" style={{ height: `${(incoming[i] / 60) * 100}%` }} />
                  <div className="flex-1 rounded-t-md bg-primary/20" style={{ height: `${(projected[i] / 60) * 100}%` }} />
                </div>
                <span className="text-xs text-muted-foreground">{m}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-6">
            <h3 className="font-display text-base font-semibold">Top clientes</h3>
            <div className="mt-4 space-y-3">
              {[
                { n: "Lúcia Souza", v: "R$ 1.620" },
                { n: "Maria Silva", v: "R$ 1.498" },
                { n: "Ricardo Lima", v: "R$ 1.200" },
                { n: "João Pereira", v: "R$ 980" },
              ].map((c) => (
                <div key={c.n}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{c.n}</span>
                    <span className="font-semibold">{c.v}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full gradient-primary" style={{ width: `${Math.random() * 50 + 50}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-base font-semibold">Distribuição por método</h3>
            <div className="mt-6 flex items-center justify-center">
              <div className="relative h-40 w-40 rounded-full" style={{
                background: `conic-gradient(var(--primary) 0 78%, var(--primary-glow) 78% 92%, oklch(0.85 0.02 160) 92% 100%)`
              }}>
                <div className="absolute inset-4 rounded-full bg-card grid place-items-center">
                  <div className="text-center">
                    <p className="font-display text-xl font-bold">98%</p>
                    <p className="text-[10px] text-muted-foreground">Via Pix</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 space-y-2 text-sm">
              <Row color="bg-primary" label="Pix" value="78%" />
              <Row color="bg-primary-glow" label="Boleto" value="14%" />
              <Row color="bg-muted-foreground/30" label="Cartão" value="8%" />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded ${color}`} /> {label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
