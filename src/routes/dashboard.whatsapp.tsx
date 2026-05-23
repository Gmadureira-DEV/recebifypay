import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/dashboard/whatsapp")({
  component: WhatsAppPage,
});

function WhatsAppPage() {
  const { profile } = useAuth();
  const connected = !!profile?.whatsapp_connected;

  return (
    <>
      <DashboardHeader
        title="WhatsApp"
        subtitle={connected ? "Conta conectada no onboarding." : "Conecte seu número para ver conversas aqui."}
      />
      <div className="p-4 sm:p-6 lg:p-8">
        <Card className="p-8 text-center">
          <p className="font-display text-lg font-semibold">
            {connected ? "Nenhuma conversa sincronizada ainda" : "WhatsApp não conectado"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {connected
              ? "Quando a integração de mensagens estiver ativa, suas conversas aparecerão nesta tela."
              : "Complete o onboarding ou conecte em Configurações quando a integração estiver disponível."}
          </p>
          <div className="mx-auto mt-6 max-w-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Buscar conversa..." className="pl-9" disabled />
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
