import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Copy, CheckCircle2, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/dashboard/pix")({
  component: PixPage,
});

function PixPage() {
  return (
    <>
      <DashboardHeader title="Pix" subtitle="Gere QR Code e cobre na hora." />
      <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
        {/* Form */}
        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Nova cobrança Pix</h2>
          <p className="text-xs text-muted-foreground">Gere um QR Code e link de pagamento em segundos.</p>
          <div className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label>Cliente</Label>
              <Input placeholder="Maria Silva" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Valor</Label>
                <Input placeholder="R$ 149,90" />
              </div>
              <div className="space-y-1.5">
                <Label>Vencimento</Label>
                <Input type="date" defaultValue="2026-05-20" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Input placeholder="Mensalidade Premium" />
            </div>
            <Button className="w-full gradient-primary text-primary-foreground shadow-soft">
              Gerar Pix e enviar no WhatsApp
            </Button>
          </div>
        </Card>

        {/* Generated */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Pix gerado</h2>
            <Badge variant="secondary" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              Aguardando pagamento
            </Badge>
          </div>
          <div className="mt-6 grid place-items-center rounded-2xl border bg-muted/30 p-6">
            <div className="grid grid-cols-12 gap-px rounded-md bg-foreground p-3">
              {Array.from({ length: 144 }).map((_, i) => (
                <div key={i} className={`h-3 w-3 ${Math.random() > 0.5 ? "bg-background" : "bg-foreground"}`} />
              ))}
            </div>
            <p className="mt-4 font-display text-2xl font-bold">R$ 149,90</p>
            <p className="text-xs text-muted-foreground">Maria Silva · Mensalidade Premium</p>
          </div>
          <div className="mt-5 space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Pix copia e cola</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value="00020126360014BR.GOV.BCB.PIX0114+5511987654321..."
                  className="font-mono text-xs"
                />
                <Button variant="outline" size="icon"><Copy className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-primary/10 p-3 text-xs text-primary">
              <CheckCircle2 className="h-4 w-4" />
              Confirmação automática ativa · você será notificado em segundos
            </div>
            <Button variant="outline" className="w-full gap-2">
              <RefreshCw className="h-3.5 w-3.5" /> Gerar novo
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
