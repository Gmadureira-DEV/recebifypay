import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CheckCircle2, MessageCircle, CreditCard, QrCode } from "lucide-react";

export const Route = createFileRoute("/dashboard/configuracoes")({
  component: ConfigPage,
});

function ConfigPage() {
  return (
    <>
      <DashboardHeader title="Configurações" subtitle="Personalize sua conta e integrações." />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        {/* Profile */}
        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Perfil</h2>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="gradient-primary text-xl font-bold text-primary-foreground">CM</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Nome</Label>
                <Input defaultValue="Carlos Mendes" />
              </div>
              <div className="space-y-1.5">
                <Label>E-mail</Label>
                <Input defaultValue="carlos@studio.com" />
              </div>
              <div className="space-y-1.5">
                <Label>Empresa</Label>
                <Input defaultValue="Studio Norte" />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp</Label>
                <Input defaultValue="(11) 98765-4321" />
              </div>
            </div>
          </div>
        </Card>

        {/* Integrations */}
        <div className="grid gap-4 lg:grid-cols-3">
          <IntegrationCard
            icon={MessageCircle}
            title="WhatsApp"
            desc="Conecte seu número via QR Code"
            connected
          />
          <IntegrationCard
            icon={CreditCard}
            title="Gateway de pagamento"
            desc="Mercado Pago conectado"
            connected
          />
          <IntegrationCard
            icon={QrCode}
            title="Chave Pix"
            desc="carlos@studio.com"
            connected
          />
        </div>

        {/* Templates */}
        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Mensagens automáticas</h2>
          <p className="text-xs text-muted-foreground">Use variáveis como {"{nome}"}, {"{valor}"} e {"{vencimento}"}.</p>
          <div className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label>Lembrete antes do vencimento</Label>
              <Textarea
                rows={3}
                defaultValue="Olá {nome}! 👋 Sua cobrança de {valor} vence em {vencimento}. Pague em segundos com o Pix abaixo:"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Confirmação de pagamento</Label>
              <Textarea
                rows={3}
                defaultValue="✅ Pagamento de {valor} confirmado! Obrigado, {nome}. Recibo enviado por e-mail."
              />
            </div>
            <div className="flex justify-end">
              <Button className="gradient-primary text-primary-foreground shadow-soft">Salvar alterações</Button>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function IntegrationCard({ icon: Icon, title, desc, connected }: any) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        {connected && (
          <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary border-primary/20">
            <CheckCircle2 className="h-3 w-3" /> Conectado
          </Badge>
        )}
      </div>
      <p className="mt-4 font-semibold">{title}</p>
      <p className="text-xs text-muted-foreground">{desc}</p>
      <Button variant="outline" size="sm" className="mt-4 w-full">Gerenciar</Button>
    </Card>
  );
}
