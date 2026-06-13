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
import { useServerFn } from "@tanstack/react-start";
import { getCompanySettingsServerFn, saveCompanySettingsServerFn } from "@/lib/company";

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

  // Company settings states
  const getCompanySettings = useServerFn(getCompanySettingsServerFn);
  const saveCompanySettings = useServerFn(saveCompanySettingsServerFn);
  const [companyName, setCompanyName] = useState("");
  const [pixReceiverName, setPixReceiverName] = useState("");
  const [pixKeyType, setPixKeyType] = useState("cpf");
  const [newPixKey, setNewPixKey] = useState("");
  const [savingCompany, setSavingCompany] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.display_name ?? "");
    setEmail(profile?.email ?? user?.email ?? "");
    setBusinessName(profile?.company_name ?? profile?.business_name ?? "");
    setPhone(profile?.phone ?? "");
    setPixKey(profile?.pix_key ?? profile?.pix_key_value ?? "");
    setDefaultMessageTemplate(profile?.default_message_template ?? "");
  }, [profile, user]);

  useEffect(() => {
    if (!userId) return;
    const fetchCompanySettings = async () => {
      try {
        const settings = await getCompanySettings({});
        if (settings) {
          setCompanyName(settings.company_name);
          setPixReceiverName(settings.pix_receiver_name);
          setPixKeyType(settings.pix_key_type);
          setNewPixKey(settings.pix_key);
        }
      } catch (err) {
        console.error("Erro ao carregar configurações de recebimento:", err);
      }
    };
    fetchCompanySettings();
  }, [userId]);

  const initials = (displayName || email || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const pixLabel = newPixKey
    ? `Manual · ${newPixKey}`
    : pixKey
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

  const handleSaveCompanySettings = async () => {
    if (!userId) return;
    if (!companyName.trim()) return toast.error("Nome da empresa é obrigatório.");
    if (!pixReceiverName.trim()) return toast.error("Favorecido é obrigatório.");
    if (!pixKeyType.trim()) return toast.error("Tipo da chave PIX é obrigatório.");
    if (!newPixKey.trim()) return toast.error("Chave PIX é obrigatória.");

    setSavingCompany(true);
    try {
      await saveCompanySettings({
        data: {
          companyName: companyName.trim(),
          pixReceiverName: pixReceiverName.trim(),
          pixKeyType: pixKeyType.trim(),
          pixKey: newPixKey.trim(),
        },
      });
      toast.success("Configurações de recebimento salvas com sucesso!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Não foi possível salvar as configurações.");
    } finally {
      setSavingCompany(false);
    }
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
                <Label>Empresa (Nome do Negócio)</Label>
                <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Nome do negócio" />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-9999" />
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button disabled={saving} onClick={save} className="gradient-primary text-primary-foreground shadow-soft">
              {saving ? "Salvando…" : "Salvar perfil"}
            </Button>
          </div>
        </Card>

        {/* NEW Configuration of Recebimento Card */}
        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Configurações de Recebimento (PIX Manual)</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Configure os dados de recebimento do Pix da sua empresa. Estes dados serão enviados automaticamente nas mensagens de cobrança aos seus clientes.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Nome da Empresa (exibido na cobrança)</Label>
              <Input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Nome da sua Empresa"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Favorecido (Recebedor do PIX)</Label>
              <Input
                value={pixReceiverName}
                onChange={(e) => setPixReceiverName(e.target.value)}
                placeholder="Nome completo do beneficiário"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo da Chave PIX</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                value={pixKeyType}
                onChange={(e) => setPixKeyType(e.target.value)}
              >
                <option value="cnpj">CNPJ</option>
                <option value="cpf">CPF</option>
                <option value="phone">Celular</option>
                <option value="email">E-mail</option>
                <option value="random">Chave Aleatória</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Chave PIX</Label>
              <Input
                value={newPixKey}
                onChange={(e) => setNewPixKey(e.target.value)}
                placeholder="Sua chave PIX"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button
              disabled={savingCompany}
              onClick={handleSaveCompanySettings}
              className="gradient-primary text-primary-foreground shadow-soft"
            >
              {savingCompany ? "Salvando…" : "Salvar Configurações"}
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
            connected={!!newPixKey || !!pixKey}
          />
        </div>

        <Card className="p-6">
          <h2 className="font-display text-base font-semibold">Mensagem de Cobrança Personalizada (WhatsApp)</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Defina o modelo de texto enviado no WhatsApp. Use variáveis como {"{{nome_cliente}}"}, {"{{company_name}}"}, {"{{valor}}"}, {"{{vencimento}}"}, {"{{pix_key}}"} e {"{{pix_receiver_name}}"}.
          </p>
          <div className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label>Template da Mensagem</Label>
              <Textarea
                rows={5}
                value={defaultMessageTemplate}
                onChange={(e) => setDefaultMessageTemplate(e.target.value)}
                placeholder={`Olá {{nome_cliente}}.\n\nAqui é {{company_name}}.\n\nIdentificamos uma cobrança pendente no valor de R$ {{valor}} com vencimento em {{vencimento}}.\n\nChave Pix: {{pix_key}}\nFavorecido: {{pix_receiver_name}}\n\nCaso já tenha efetuado o pagamento, desconsidere esta mensagem.\n\nAtenciosamente,\n{{company_name}}`}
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

