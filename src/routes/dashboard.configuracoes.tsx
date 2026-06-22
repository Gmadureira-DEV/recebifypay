import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, MessageCircle, CreditCard, QrCode, Users, Lock, Trash2, Palette, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getEffectiveUserId } from "@/lib/tenant";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import {
  getCompanySettingsServerFn,
  saveCompanySettingsServerFn,
  getTeamMembersServerFn,
  addTeamMemberServerFn,
  removeTeamMemberServerFn,
  getCustomPaymentPageServerFn,
  saveCustomPaymentPageServerFn
} from "@/lib/company";
import { canAccessFeatureClient } from "@/lib/gating";
import { getWhatsAppStatusFn, disconnectWhatsAppFn } from "@/lib/whatsapp";
import { trackSettingsViewed } from "@/lib/pixel";

export const Route = createFileRoute("/dashboard/configuracoes")({
  component: ConfigPage,
});

type TeamMember = {
  id: string;
  owner_id: string;
  member_id: string;
  role: "admin" | "staff";
  profiles: {
    display_name: string | null;
    email: string | null;
  } | null;
};

function ConfigPage() {
  const { user, profile, refreshProfile } = useAuth();
  const userId = getEffectiveUserId(user?.id);
  const navigate = useNavigate();

  // Profile fields
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [defaultMessageTemplate, setDefaultMessageTemplate] = useState("");
  const [saving, setSaving] = useState(false);

  // WhatsApp connection modal states
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappStatus, setWhatsappStatus] = useState<"connected" | "disconnected" | "connecting">("disconnected");
  const [whatsappQr, setWhatsappQr] = useState<string | null>(null);
  const [whatsappLoading, setWhatsappLoading] = useState(false);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  const getWhatsAppStatus = useServerFn(getWhatsAppStatusFn);
  const disconnectWhatsApp = useServerFn(disconnectWhatsAppFn);

  // Poll status when modal is open and not connected
  useEffect(() => {
    if (!whatsappModalOpen || whatsappStatus === "connected" || disconnecting) return;

    let active = true;
    const fetchStatus = async () => {
      try {
        const res = await getWhatsAppStatus();
        if (!active) return;
        
        if (res.error) {
          setWhatsappError(res.error);
          return;
        }

        setWhatsappStatus(res.status);
        if (res.status === "connected") {
          setWhatsappQr(null);
          setWhatsappError(null);
          refreshProfile(); // refresh local profile state to show connected on settings card
        } else {
          if (res.qrcode) {
            setWhatsappQr(res.qrcode);
          }
          setWhatsappError(null);
        }
      } catch (err: any) {
        if (!active) return;
        setWhatsappError(err.message || "Erro de conexão com o servidor.");
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [whatsappModalOpen, whatsappStatus, disconnecting]);

  useEffect(() => {
    if (whatsappStatus === "connected") {
      import("@/lib/pixel").then(({ trackWhatsAppConnected, trackContact }) => {
        trackWhatsAppConnected({ timestamp: Date.now() });
        trackContact({ content_name: "WhatsApp Connected" });
      }).catch((err) => console.error("Failed to track WhatsApp connection in settings:", err));
    }
  }, [whatsappStatus]);

  const handleDisconnectWhatsApp = async () => {
    if (!confirm("Tem certeza que deseja desconectar o WhatsApp atual? Isso irá invalidar a conexão e parar os disparos até que você conecte novamente.")) {
      return;
    }
    setDisconnecting(true);
    setWhatsappLoading(true);
    try {
      const res = await disconnectWhatsApp();
      if (res.error) {
        toast.error("Erro ao desconectar: " + res.error);
      } else {
        toast.success("WhatsApp desconectado com sucesso!");
        setWhatsappStatus("disconnected");
        setWhatsappQr(null);
        refreshProfile();
      }
    } catch (err: any) {
      toast.error("Erro de rede ao desconectar.");
    } finally {
      setDisconnecting(false);
      setWhatsappLoading(false);
    }
  };

  // Company settings states
  const getCompanySettings = useServerFn(getCompanySettingsServerFn);
  const saveCompanySettings = useServerFn(saveCompanySettingsServerFn);
  const [companyName, setCompanyName] = useState("");
  const [pixReceiverName, setPixReceiverName] = useState("");
  const [pixKeyType, setPixKeyType] = useState("cpf");
  const [newPixKey, setNewPixKey] = useState("");
  const [savingCompany, setSavingCompany] = useState(false);

  // Gating & Business features check
  const isBusiness = canAccessFeatureClient(profile, "team_system");

  // Team management states
  const getTeamMembers = useServerFn(getTeamMembersServerFn);
  const addTeamMember = useServerFn(addTeamMemberServerFn);
  const removeTeamMember = useServerFn(removeTeamMemberServerFn);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "staff">("staff");
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Custom Payment Page settings states
  const getCustomPaymentPage = useServerFn(getCustomPaymentPageServerFn);
  const saveCustomPaymentPage = useServerFn(saveCustomPaymentPageServerFn);
  const [customCompanyName, setCustomCompanyName] = useState("");
  const [customLogoUrl, setCustomLogoUrl] = useState("");
  const [customThemeColor, setCustomThemeColor] = useState("#000000");
  const [customLayout, setCustomLayout] = useState("classic");
  const [savingCustomPaymentPage, setSavingCustomPaymentPage] = useState(false);

  useEffect(() => {
    trackSettingsViewed();
  }, []);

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

  // Fetch Business only features if user has access
  useEffect(() => {
    if (!userId || !isBusiness) return;

    const fetchTeam = async () => {
      setLoadingTeam(true);
      try {
        const members = await getTeamMembers({});
        setTeamMembers((members || []) as unknown as TeamMember[]);
      } catch (err) {
        console.error("Erro ao carregar equipe:", err);
      } finally {
        setLoadingTeam(false);
      }
    };

    const fetchCustomPayment = async () => {
      try {
        const page = await getCustomPaymentPage({});
        if (page) {
          setCustomCompanyName(page.company_name || "");
          setCustomLogoUrl(page.logo_url || "");
          setCustomThemeColor(page.theme_color || "#000000");
          setCustomLayout(page.layout || "classic");
        } else {
          // pre-populate with profile name if empty
          setCustomCompanyName(profile?.company_name ?? profile?.business_name ?? "");
        }
      } catch (err) {
        console.error("Erro ao carregar página de pagamento:", err);
      }
    };

    fetchTeam();
    fetchCustomPayment();
  }, [userId, isBusiness, profile]);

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

  // Team actions
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      await addTeamMember({ data: { email: inviteEmail.trim(), role: inviteRole } });
      toast.success("Membro adicionado com sucesso!");
      setInviteEmail("");
      // Refresh list
      const members = await getTeamMembers({});
      setTeamMembers((members || []) as unknown as TeamMember[]);
    } catch (err: any) {
      toast.error(err.message || "Não foi possível adicionar o membro.");
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm("Tem certeza que deseja remover este membro da equipe?")) return;
    setRemovingId(memberId);
    try {
      await removeTeamMember({ data: { memberId } });
      toast.success("Membro removido.");
      setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
    } catch (err: any) {
      toast.error(err.message || "Erro ao remover membro.");
    } finally {
      setRemovingId(null);
    }
  };

  // Custom Payment Page actions
  const handleSaveCustomPage = async () => {
    if (!customCompanyName.trim()) {
      return toast.error("Nome da empresa é obrigatório.");
    }
    setSavingCustomPaymentPage(true);
    try {
      await saveCustomPaymentPage({
        data: {
          companyName: customCompanyName.trim(),
          logoUrl: customLogoUrl.trim() || null,
          themeColor: customThemeColor,
          layout: customLayout
        }
      });
      toast.success("Página de pagamento personalizada salva com sucesso!");
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar personalização.");
    } finally {
      setSavingCustomPaymentPage(false);
    }
  };

  return (
    <>
      <DashboardHeader title="Configurações" subtitle="Personalize sua conta e integrações." />
      <div className="space-y-6 p-4 sm:p-6 lg:p-8">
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

        {/* Configuration of Recebimento Card */}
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
            desc={profile?.whatsapp_connected ? "Seu número está ativo e enviando cobranças." : "Conecte seu WhatsApp para enviar mensagens automáticas."}
            connected={!!profile?.whatsapp_connected}
            onManage={() => setWhatsappModalOpen(true)}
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

        {/* Gestão de Equipe (Business Gated) */}
        <Card className="relative overflow-hidden p-6 border-slate-200">
          <div className="flex items-center justify-between border-b pb-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" /> Gestão de Equipe
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Adicione administradores ou funcionários para gerenciar suas cobranças de forma conjunta.
              </p>
            </div>
            {!isBusiness && (
              <Badge variant="outline" className="border-amber-500/20 bg-amber-500/10 text-amber-600 gap-1 font-semibold">
                <Lock className="h-3 w-3" /> Plano Business
              </Badge>
            )}
          </div>

          <div className={!isBusiness ? "opacity-30 pointer-events-none filter blur-[1.5px]" : ""}>
            {/* Form to Invite */}
            <form onSubmit={handleAddMember} className="grid gap-4 sm:grid-cols-3 items-end mb-6">
              <div className="space-y-1.5 sm:col-span-1">
                <Label>E-mail do Membro</Label>
                <Input
                  type="email"
                  placeholder="email@membro.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  disabled={!isBusiness || inviting}
                  required={isBusiness}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-1">
                <Label>Cargo / Permissão</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  disabled={!isBusiness || inviting}
                >
                  <option value="admin">Administrador (Total)</option>
                  <option value="staff">Funcionário (Visualização/Envio)</option>
                </select>
              </div>
              <Button
                type="submit"
                disabled={!isBusiness || inviting || !inviteEmail}
                className="gradient-primary text-primary-foreground shadow-soft sm:col-span-1 h-9"
              >
                {inviting ? "Convidando..." : "Convidar"}
              </Button>
            </form>

            {/* Members List */}
            <div className="border rounded-lg divide-y bg-card/50">
              {loadingTeam ? (
                <div className="p-4 text-center text-xs text-muted-foreground">Carregando membros da equipe...</div>
              ) : teamMembers.length === 0 ? (
                <div className="p-4 text-center text-xs text-muted-foreground">Nenhum membro na equipe ainda.</div>
              ) : (
                teamMembers.map((member) => {
                  const mEmail = member.profiles?.email || "—";
                  const mName = member.profiles?.display_name || "Membro";
                  const mInitials = mName.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();
                  return (
                    <div key={member.id} className="flex items-center justify-between p-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{mInitials}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{mName}</p>
                          <p className="text-xs text-muted-foreground">{mEmail}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className={member.role === 'admin' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-50 text-slate-700 border-slate-200'}>
                          {member.role === "admin" ? "Admin" : "Staff"}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          disabled={removingId === member.id}
                          onClick={() => handleRemoveMember(member.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {!isBusiness && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/20 backdrop-blur-xs p-6 text-center">
              <div className="rounded-full bg-primary/10 p-3 text-primary mb-3">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-semibold">Módulo de Equipe Bloqueado</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Apenas clientes no plano Business podem convidar funcionários e gerenciar permissões.
              </p>
              <Button onClick={() => navigate({ to: "/planos" })} className="gradient-primary text-primary-foreground font-semibold shadow-soft">
                Fazer Upgrade para Business
              </Button>
            </div>
          )}
        </Card>

        {/* Página de Pagamento Personalizada (Business Gated) */}
        <Card className="relative overflow-hidden p-6 border-slate-200">
          <div className="flex items-center justify-between border-b pb-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold flex items-center gap-2">
                <Palette className="h-5 w-5 text-primary" /> Página de Pagamento Personalizada
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Personalize a página pública que seu cliente acessa para ver a cobrança Pix e o QR Code.
              </p>
            </div>
            {!isBusiness && (
              <Badge variant="outline" className="border-amber-500/20 bg-amber-500/10 text-amber-600 gap-1 font-semibold">
                <Lock className="h-3 w-3" /> Plano Business
              </Badge>
            )}
          </div>

          <div className={!isBusiness ? "opacity-30 pointer-events-none filter blur-[1.5px]" : ""}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Nome da Empresa (Página de Fatura)</Label>
                  <Input
                    placeholder="Minha Empresa Ltda"
                    value={customCompanyName}
                    onChange={(e) => setCustomCompanyName(e.target.value)}
                    disabled={!isBusiness}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>URL do Logotipo da Empresa</Label>
                  <Input
                    placeholder="https://suaempresa.com/logo.png"
                    value={customLogoUrl}
                    onChange={(e) => setCustomLogoUrl(e.target.value)}
                    disabled={!isBusiness}
                  />
                  <p className="text-[10px] text-muted-foreground">Cole o link da imagem do seu logo (PNG ou JPG com fundo transparente).</p>
                </div>

                <div className="space-y-2">
                  <Label>Cor de Destaque da Fatura</Label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      className="h-10 w-10 cursor-pointer rounded-lg border border-input bg-transparent"
                      value={customThemeColor}
                      onChange={(e) => setCustomThemeColor(e.target.value)}
                      disabled={!isBusiness}
                    />
                    <Input
                      type="text"
                      className="font-mono"
                      placeholder="#000000"
                      value={customThemeColor}
                      onChange={(e) => setCustomThemeColor(e.target.value)}
                      disabled={!isBusiness}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {["#6366F1", "#10B981", "#F43F5E", "#F59E0B", "#000000", "#2563EB"].map((color) => (
                      <button
                        key={color}
                        type="button"
                        className="h-6 w-6 rounded-full border border-border transition-transform hover:scale-110"
                        style={{ backgroundColor: color }}
                        onClick={() => setCustomThemeColor(color)}
                        disabled={!isBusiness}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Modelo de Layout</Label>
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                    value={customLayout}
                    onChange={(e) => setCustomLayout(e.target.value)}
                    disabled={!isBusiness}
                  >
                    <option value="classic">Clássico (Foco no Pix)</option>
                    <option value="modern">Moderno (Detalhado com Itens)</option>
                  </select>
                </div>
              </div>

              {/* Visual Live Preview Box */}
              <div className="border rounded-xl p-4 bg-muted/40 flex flex-col justify-between min-h-[240px]">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Pré-visualização da Fatura</span>
                  <div className="mt-4 flex items-center gap-3">
                    {customLogoUrl ? (
                      <img src={customLogoUrl} alt="Logo" className="h-8 max-w-[120px] object-contain rounded-md" onError={(e) => (e.currentTarget.style.display = "none")} />
                    ) : (
                      <div className="h-8 w-8 rounded-md flex items-center justify-center text-xs font-bold font-display text-white" style={{ backgroundColor: customThemeColor }}>
                        {(customCompanyName || "E")[0]?.toUpperCase() || "E"}
                      </div>
                    )}
                    <span className="text-sm font-semibold">{customCompanyName || "Sua Empresa"}</span>
                  </div>
                  <div className="mt-6 border-t pt-4 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Valor Cobrado:</span>
                      <span className="font-semibold text-foreground">R$ 150,00</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Vencimento:</span>
                      <span className="font-semibold text-foreground">15/06/2026</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t flex flex-col items-center">
                  <div className="h-20 w-20 bg-card border rounded-lg flex items-center justify-center text-[10px] text-muted-foreground">
                    [ QR CODE ]
                  </div>
                  <Button size="sm" className="mt-3 w-full text-xs text-white" style={{ backgroundColor: customThemeColor }}>
                    Copiar Código Pix
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button
                disabled={!isBusiness || savingCustomPaymentPage}
                onClick={handleSaveCustomPage}
                className="gradient-primary text-primary-foreground shadow-soft"
              >
                {savingCustomPaymentPage ? "Salvando..." : "Salvar Página de Pagamento"}
              </Button>
            </div>
          </div>

          {!isBusiness && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/20 backdrop-blur-xs p-6 text-center">
              <div className="rounded-full bg-primary/10 p-3 text-primary mb-3">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-semibold">Página de Pagamento Bloqueada</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Apenas clientes no plano Business podem personalizar logo, cores e layout de suas faturas.
              </p>
              <Button onClick={() => navigate({ to: "/planos" })} className="gradient-primary text-primary-foreground font-semibold shadow-soft">
                Fazer Upgrade para Business
              </Button>
            </div>
          )}
        </Card>
      </div>

      <Dialog open={whatsappModalOpen} onOpenChange={(open) => {
        setWhatsappModalOpen(open);
        if (!open) {
          // Clean states when modal closes
          setWhatsappQr(null);
          setWhatsappError(null);
        }
      }}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-base font-semibold">
              <MessageCircle className="h-5 w-5 text-primary" /> Conexão do WhatsApp
            </DialogTitle>
          </DialogHeader>

          <div className="py-6 flex flex-col items-center justify-center text-center">
            {disconnecting ? (
              <div className="space-y-3 py-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                <p className="text-sm font-medium">Desconectando número atual...</p>
                <p className="text-xs text-muted-foreground">Limpando a sessão na API...</p>
              </div>
            ) : profile?.whatsapp_connected ? (
              <div className="space-y-4 w-full">
                <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <div>
                  <h3 className="font-semibold text-base text-foreground">WhatsApp Conectado!</h3>
                  <p className="text-xs text-muted-foreground mt-1 px-4">
                    Sua conta de WhatsApp está ativa e pronta para enviar cobranças automáticas para seus clientes.
                  </p>
                </div>
                <div className="pt-4 border-t w-full">
                  <Button 
                    variant="destructive" 
                    onClick={handleDisconnectWhatsApp}
                    className="w-full flex items-center justify-center gap-1.5 font-medium shadow-soft text-xs cursor-pointer"
                    disabled={whatsappLoading}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Desconectar WhatsApp (Trocar Número)
                  </Button>
                </div>
              </div>
            ) : whatsappStatus === "connecting" ? (
              <div className="space-y-3 py-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                <p className="text-sm font-medium">Estabelecendo conexão...</p>
                <p className="text-xs text-muted-foreground">Aguarde enquanto autenticamos o aparelho.</p>
              </div>
            ) : (
              <div className="space-y-4 w-full">
                <div className="text-xs text-muted-foreground px-2">
                  Abra o WhatsApp no seu celular, vá em <strong>Aparelhos conectados</strong> &gt; <strong>Conectar um aparelho</strong> e aponte a câmera para o QR Code abaixo.
                </div>

                {whatsappError && (
                  <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-lg border border-destructive/20 font-medium">
                    {whatsappError}
                  </div>
                )}

                <div className="relative mx-auto border rounded-xl p-3 bg-white shadow-soft flex items-center justify-center min-h-[200px] min-w-[200px]">
                  {whatsappQr ? (
                    <img src={whatsappQr} alt="WhatsApp QR Code" className="h-[200px] w-[200px] object-contain rounded-md" />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      <span className="text-[10px] text-muted-foreground font-medium">Gerando QR Code...</span>
                    </div>
                  )}
                </div>

                <p className="text-[10px] text-muted-foreground italic">
                  O QR code expira e se renova automaticamente a cada 40 segundos para sua segurança.
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function IntegrationCard({ icon: Icon, title, desc, connected, onManage }: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  connected: boolean;
  onManage?: () => void;
}) {
  return (
    <Card className="p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </div>
          {connected && (
            <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary border-primary/20 bg-emerald-50 text-emerald-700 border-emerald-200">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Ativo
            </Badge>
          )}
        </div>
        <p className="mt-4 font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground mt-1">{desc}</p>
      </div>
      <Button 
        variant="outline" 
        size="sm" 
        className="mt-4 w-full cursor-pointer hover:bg-primary/5 transition-all" 
        onClick={onManage}
        disabled={!onManage}
      >
        {connected ? "Gerenciar" : "Conectar"}
      </Button>
    </Card>
  );
}
