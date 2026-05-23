import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard/automacoes")({
  component: AutomacoesPage,
});

function AutomacoesPage() {
  return (
    <>
      <DashboardHeader
        title="Automações"
        subtitle="Configure seu fluxo de cobrança no piloto automático."
        action={
          <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft" disabled>
            <Plus className="mr-1 h-4 w-4" /> Nova automação
          </Button>
        }
      />
      <div className="space-y-4 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { l: "Automações ativas", v: "0" },
            { l: "Mensagens enviadas", v: "0" },
            { l: "Taxa de resposta", v: "—" },
          ].map((s) => (
            <Card key={s.l} className="p-5">
              <p className="text-xs text-muted-foreground">{s.l}</p>
              <p className="mt-2 font-display text-2xl font-bold">{s.v}</p>
            </Card>
          ))}
        </div>
        <Card className="p-8 text-center">
          <p className="font-display text-lg font-semibold">Nenhuma automação configurada</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Cadastre clientes e cobranças primeiro. As automações de lembrete e Pix serão listadas aqui.
          </p>
        </Card>
      </div>
    </>
  );
}
