import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertTriangle, Repeat, Send, Plus, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard/automacoes")({
  component: AutomacoesPage,
});

const automations = [
  { icon: Bell, title: "Lembrete antes do vencimento", desc: "Envia mensagem 1 dia antes do vencimento.", active: true, runs: "1.247 envios" },
  { icon: Send, title: "Mensagem no dia do vencimento", desc: "Envia cobrança no dia exato com Pix anexo.", active: true, runs: "892 envios" },
  { icon: AlertTriangle, title: "Cobrança após atraso", desc: "Envia 1 dia, 3 dias e 7 dias após vencer.", active: true, runs: "184 envios" },
  { icon: Repeat, title: "Follow-up automático", desc: "Mensagem gentil de acompanhamento após 14 dias.", active: false, runs: "0 envios" },
  { icon: Bot, title: "Confirmação automática de pagamento", desc: "Envia recibo no WhatsApp ao receber Pix.", active: true, runs: "2.108 envios" },
];

function AutomacoesPage() {
  return (
    <>
      <DashboardHeader
        title="Automações"
        subtitle="Configure seu fluxo de cobrança no piloto automático."
        action={
          <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
            <Plus className="mr-1 h-4 w-4" /> Nova automação
          </Button>
        }
      />
      <div className="space-y-4 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { l: "Automações ativas", v: "4" },
            { l: "Mensagens enviadas", v: "4.431" },
            { l: "Taxa de resposta", v: "82%" },
          ].map((s) => (
            <Card key={s.l} className="p-5">
              <p className="text-xs text-muted-foreground">{s.l}</p>
              <p className="mt-1 font-display text-2xl font-bold gradient-text">{s.v}</p>
            </Card>
          ))}
        </div>

        <div className="space-y-3">
          {automations.map((a) => (
            <Card key={a.title} className="flex items-center gap-4 p-5 transition-all hover:shadow-elegant">
              <div className={`grid h-11 w-11 place-items-center rounded-xl ${a.active ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                <a.icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{a.title}</p>
                  {a.active && <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary">Ativa</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{a.desc}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{a.runs}</p>
              </div>
              <Switch defaultChecked={a.active} />
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
