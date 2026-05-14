import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "./dashboard.index";
import { Plus, Repeat, Calendar, MessageSquare } from "lucide-react";

export const Route = createFileRoute("/dashboard/cobrancas")({
  component: CobrancasPage,
});

const charges = [
  { client: "Maria Silva", desc: "Mensalidade Premium", value: "R$ 149,90", due: "15 mai 2026", type: "Recorrente", status: "Pago" },
  { client: "João Pereira", desc: "Plano Mensal", value: "R$ 89,00", due: "16 mai 2026", type: "Recorrente", status: "Pago" },
  { client: "Ana Costa", desc: "Consultoria", value: "R$ 320,00", due: "12 mai 2026", type: "Única", status: "Atrasado" },
  { client: "Paulo Mendes", desc: "Mensalidade Básica", value: "R$ 49,90", due: "17 mai 2026", type: "Recorrente", status: "Pendente" },
  { client: "Lúcia Souza", desc: "Pacote Trimestral", value: "R$ 540,00", due: "20 mai 2026", type: "Única", status: "Enviado" },
  { client: "Ricardo Lima", desc: "Setup inicial", value: "R$ 1.200,00", due: "22 mai 2026", type: "Única", status: "Enviado" },
];

function CobrancasPage() {
  return (
    <>
      <DashboardHeader
        title="Cobranças"
        subtitle="Crie, envie e acompanhe todas as cobranças."
        action={
          <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
            <Plus className="mr-1 h-4 w-4" /> Nova cobrança
          </Button>
        }
      />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { l: "Total", v: "R$ 12.480", c: "32" },
            { l: "Pagas", v: "R$ 8.290", c: "21" },
            { l: "Pendentes", v: "R$ 3.870", c: "8" },
            { l: "Atrasadas", v: "R$ 320", c: "3" },
          ].map((s) => (
            <Card key={s.l} className="p-4">
              <p className="text-xs text-muted-foreground">{s.l}</p>
              <p className="mt-1 font-display text-xl font-bold">{s.v}</p>
              <p className="text-[10px] text-muted-foreground">{s.c} cobranças</p>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b p-4">
            <Badge variant="secondary" className="cursor-pointer">Todas</Badge>
            <Badge variant="outline" className="cursor-pointer">Pagas</Badge>
            <Badge variant="outline" className="cursor-pointer">Pendentes</Badge>
            <Badge variant="outline" className="cursor-pointer">Atrasadas</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Cliente</th>
                  <th className="px-5 py-3 font-medium">Descrição</th>
                  <th className="px-5 py-3 font-medium">Valor</th>
                  <th className="px-5 py-3 font-medium">Vencimento</th>
                  <th className="px-5 py-3 font-medium">Tipo</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {charges.map((c, i) => (
                  <tr key={i} className="border-t hover:bg-muted/30">
                    <td className="px-5 py-3 font-medium">{c.client}</td>
                    <td className="px-5 py-3 text-muted-foreground">{c.desc}</td>
                    <td className="px-5 py-3 font-semibold">{c.value}</td>
                    <td className="px-5 py-3 text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3 w-3" /> {c.due}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {c.type === "Recorrente" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-primary">
                          <Repeat className="h-3 w-3" /> Recorrente
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Única</span>
                      )}
                    </td>
                    <td className="px-5 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-5 py-3 text-right">
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <MessageSquare className="h-3.5 w-3.5" />
                      </Button>
                    </td>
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
