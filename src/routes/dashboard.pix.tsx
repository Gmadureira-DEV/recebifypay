import { createFileRoute, Link } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/dashboard/pix")({
  component: PixPage,
});

function PixPage() {
  const { profile } = useAuth();
  const hasPix = !!profile?.pix_key_value;

  return (
    <>
      <DashboardHeader title="Pix" subtitle="Gere QR Code e cobre na hora." />
      <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Nova cobrança Pix</h2>
          <p className="text-xs text-muted-foreground">Gere um QR Code e link de pagamento em segundos.</p>
          {!hasPix && (
            <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800">
              Configure sua chave Pix no{" "}
              <Link to="/onboarding" className="font-medium underline">onboarding</Link> ou em{" "}
              <Link to="/dashboard/configuracoes" className="font-medium underline">configurações</Link>.
            </p>
          )}
          <div className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label>Cliente</Label>
              <Input placeholder="Selecione ou digite o cliente" disabled={!hasPix} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Valor</Label>
                <Input placeholder="R$ 0,00" disabled={!hasPix} />
              </div>
              <div className="space-y-1.5">
                <Label>Vencimento</Label>
                <Input type="date" disabled={!hasPix} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Input placeholder="Descrição da cobrança" disabled={!hasPix} />
            </div>
            <Button className="w-full gradient-primary text-primary-foreground shadow-soft" disabled={!hasPix}>
              Gerar Pix (em breve)
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Pix gerado</h2>
          <div className="mt-6 grid place-items-center rounded-2xl border border-dashed bg-muted/30 p-12 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhum Pix gerado ainda. Os QR Codes aparecerão aqui após você criar uma cobrança.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
