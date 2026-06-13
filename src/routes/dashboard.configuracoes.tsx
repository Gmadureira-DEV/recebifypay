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
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getEffectiveUserId } from "@/lib/tenant";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/configuracoes")({
  component: ConfigPage,
});

function ConfigPage() {
  const { user, profile, refreshProfile } = useAuth();
  const userId = getEffectiveUserId(user?.id);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [defaultMessageTemplate, setDefaultMessageTemplate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.display_name ?? "");
    setEmail(profile?.email ?? user?.email ?? "");
    setBusinessName(profile?.company_name ?? profile?.business_name ?? "");
    setPhone(profile?.phone ?? "");
    setPixKey(profile?.pix_key ?? profile?.pix_key_value ?? "");
    setDefaultMessageTemplate(profile?.default_message_template ?? "");
  }, [profile, user]);

  const initials = (displayName || email || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const pixLabel = pixKey
    ? `Manual · ${pixKey}`
    : "Não configurada";

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim() || null,
        email: email.trim() || null,
        business_name: businessName.trim() || null,
        company_name: businessName.trim() || null,
        phone: phone.trim() || null,
        pix_key_value: pixKey.trim() || null,
        pix_key: pixKey.trim() || null,
        default_message_template: defaultMessageTemplate.trim() || null,
      })
      .eq("user_id", userId);
    setSaving(false);
    if (error) {
      toast.error("Não foi possível salvar. Verifique se as migrations foram aplicadas.");
      return;
    }
    await refreshProfile();
    toast.success("Perfil atualizado.");
  };

  return (
    <>
      <DashboardHeader title="Configurações" subtitle="Personalize sua conta e integrações." />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Perfil</h2>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="gradient-primary text-xl font-bold text-primary-foreground">{initials}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Nome</Label>
                <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Seu nome" />
              </div>
              <div className="space-y-1.5">
                <Label>E-mail</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
              </div>
              <div className="space-y-1.5">
                <Label>Empresa</Label>
                <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Nome do negócio" />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-9999" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Chave Pix para Recebimento</Label>
                <Input value={pixKey} onChange={(e) => setPixKey(e.target.value)} placeholder="Sua chave Pix (CPF, CNPJ, E-mail ou Telefone)" />
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button disabled={saving} onClick={save} className="gradient-primary text-primary-foreground shadow-soft">
              {saving ? "Salvando…" : "Salvar perfil"}
            </Button>
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-3">
          <IntegrationCard
            icon={MessageCircle}
            title="WhatsApp"
            desc={profile?.whatsapp_connected ? "Conectado no onboarding" : "Conecte no onboarding ou em breve aqui"}
            connected={!!profile?.whatsapp_connected}
          />
          <IntegrationCard
            icon={CreditCard}
            title="Gateway de pagamento"
            desc="Integração em breve (Mercado Pago)"
            connected={false}
          />
          <IntegrationCard
            icon={QrCode}
            title="Chave Pix"
            desc={pixLabel}
            connected={!!pixKey}
          />
        </div>

        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Mensagem de Cobrança Personalizada (WhatsApp)</h2>
          <p className="text-xs text-muted-foreground">
            Defina o modelo de texto enviado no WhatsApp. Use variáveis como {"{cliente_nome}"}, {"{company_name}"}, {"{valor}"}, {"{vencimento}"} e {"{pix_information}"}.
          </p>
          <div className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label>Template da Mensagem</Label>
              <Textarea
                rows={5}
                value={defaultMessageTemplate}
                onChange={(e) => setDefaultMessageTemplate(e.target.value)}
                placeholder={`Olá {cliente_nome}.\n\nAqui é {company_name}.\n\nIdentificamos uma cobrança pendente no valor de R$ {valor} com vencimento em {vencimento}.\n\n{pix_information}\n\nCaso já tenha efetuado o pagamento, desconsidere esta mensagem.\n\nAtenciosamente,\n{company_name}`}
              />
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function IntegrationCard({ icon: Icon, title, desc, connected }: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  connected: boolean;
}) {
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
      <Button variant="outline" size="sm" className="mt-4 w-full" disabled={!connected}>
        Gerenciar
      </Button>
    </Card>
  );
}
