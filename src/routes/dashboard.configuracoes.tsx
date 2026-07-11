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
import { CheckCircle2, MessageCircle, CreditCard, QrCode, Users, Lock, Trash2, Palette, Loader2, RefreshCw, Receipt, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffectiveUserId } from "@/lib/tenant";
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
import { getReceiptSettingsServerFn, saveReceiptSettingsServerFn } from "@/lib/receipts";
import { canAccessFeatureClient } from "@/lib/gating";
import { getWhatsAppStatusFn, disconnectWhatsAppFn, requestWhatsAppPairingCodeFn } from "@/lib/whatsapp";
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
  const userId = useEffectiveUserId(user?.id);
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

  // New states for pairing code
  const [isPairingMode, setIsPairingMode] = useState(false);
  const [pairingPhone, setPairingPhone] = useState("");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [requestingPairing, setRequestingPairing] = useState(false);
  const [showQrFirst, setShowQrFirst] = useState(false);
  const [isTutorialExpanded, setIsTutorialExpanded] = useState(false);

  const getWhatsAppStatus = useServerFn(getWhatsAppStatusFn);
  const disconnectWhatsApp = useServerFn(disconnectWhatsAppFn);
  const requestWhatsAppPairingCode = useServerFn(requestWhatsAppPairingCodeFn);

  // Poll status when modal is open and not connected
  useEffect(() => {
    if (!whatsappModalOpen || whatsappStatus === "connected" || disconnecting) return;

    let active = true;
    const startTime = Date.now();
    const TIMEOUT_MS = 120000; // 2 minutes

    const fetchStatus = async () => {
      // Check timeout
      if (Date.now() - startTime >= TIMEOUT_MS) {
        if (active) {
          setWhatsappError("Tempo limite de conexão atingido (2 minutos). Por favor, tente novamente.");
          setPairingCode(null);
        }
        cleanup();
        return;
      }

      try {
        const res = await getWhatsAppStatus({ data: { preventQr: isPairingMode } });
        if (!active) return;
        
        if (res.error) {
          setWhatsappError(res.error);
          cleanup();
          return;
        }

        setWhatsappStatus(res.status);
        if (res.status === "connected") {
          setWhatsappQr(null);
          setWhatsappError(null);
          setPairingCode(null);
          refreshProfile(); // refresh local profile state to show connected on settings card
          cleanup();
        } else {
          if (res.qrcode) {
            setWhatsappQr(res.qrcode);
          }
          setWhatsappError(null);
        }
      } catch (err: any) {
        if (!active) return;
        setWhatsappError(err.message || "Erro de conexão com o servidor.");
        cleanup();
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);

    const cleanup = () => {
      active = false;
      clearInterval(interval);
    };

    return cleanup;
  }, [whatsappModalOpen, whatsappStatus, disconnecting, isPairingMode]);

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

  const handleGeneratePairingCode = async () => {
    if (!pairingPhone.trim()) return;
    
    setRequestingPairing(true);
    setWhatsappError(null);
    try {
      const res = await requestWhatsAppPairingCode({ data: { phone: pairingPhone.trim() } });
      if (res.error) {
        if (res.fallbackToQr) {
          toast.warning("Código de Pareamento não suportado pelo servidor. Usando QR Code.");
          setShowQrFirst(true);
          setIsPairingMode(false);
          if (res.qrcode) {
            setWhatsappQr(res.qrcode);
          }
        } else {
          setWhatsappError(res.error);
        }
      } else if (res.pairingCode) {
        setPairingCode(res.pairingCode);
        toast.success("Código de Pareamento gerado com sucesso!");
      }
    } catch (err: any) {
      setWhatsappError(err.message || "Erro de rede ao solicitar código de pareamento.");
    } finally {
      setRequestingPairing(false);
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

  // Custom Receipt settings states
  const getReceiptSettings = useServerFn(getReceiptSettingsServerFn);
  const saveReceiptSettings = useServerFn(saveReceiptSettingsServerFn);
  const [receiptCompanyName, setReceiptCompanyName] = useState("");
  const [receiptTradeName, setReceiptTradeName] = useState("");
  const [receiptLogoUrl, setReceiptLogoUrl] = useState("");
  const [receiptPrimaryColor, setReceiptPrimaryColor] = useState("#10b981");
  const [receiptTitleColor, setReceiptTitleColor] = useState("#111827");
  const [receiptAccentColor, setReceiptAccentColor] = useState("#3b82f6");
  const [receiptFooterMessage, setReceiptFooterMessage] = useState("");
  const [receiptCustomMessage, setReceiptCustomMessage] = useState("");
  const [receiptCnpj, setReceiptCnpj] = useState("");
  const [receiptPhone, setReceiptPhone] = useState("");
  const [receiptEmail, setReceiptEmail] = useState("");
  const [receiptWebsite, setReceiptWebsite] = useState("");
  const [receiptAddress, setReceiptAddress] = useState("");
  const [savingReceiptSettings, setSavingReceiptSettings] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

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

    const fetchReceiptSettings = async () => {
      try {
        const settings = await getReceiptSettings({});
        if (settings) {
          setReceiptCompanyName(settings.company_name || "");
          setReceiptTradeName(settings.trade_name || "");
          setReceiptLogoUrl(settings.logo_url || "");
          setReceiptPrimaryColor(settings.primary_color || "#10b981");
          setReceiptTitleColor(settings.title_color || "#111827");
          setReceiptAccentColor(settings.accent_color || "#3b82f6");
          setReceiptFooterMessage(settings.footer_message || "");
          setReceiptCustomMessage(settings.custom_message || "");
          setReceiptCnpj(settings.cnpj || "");
          setReceiptPhone(settings.phone || "");
          setReceiptEmail(settings.email || "");
          setReceiptWebsite(settings.website || "");
          setReceiptAddress(settings.address || "");
        } else {
          setReceiptCompanyName(profile?.company_name ?? profile?.business_name ?? "");
          setReceiptCustomMessage("Olá {{cliente_nome}}!\n\nRecebemos seu pagamento com sucesso.\n\nSegue abaixo seu recibo.\n\nMuito obrigado pela confiança!");
          setReceiptFooterMessage("Obrigado pela preferência!\nEm caso de dúvidas entre em contato conosco.");
        }
      } catch (err) {
        console.error("Erro ao carregar configurações de recibo:", err);
      }
    };

    fetchTeam();
    fetchCustomPayment();
    fetchReceiptSettings();
  }, [userId, isBusiness, profile?.id, profile?.company_name, profile?.business_name]);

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

  const handleSaveReceiptSettings = async () => {
    if (!userId) return;
    setSavingReceiptSettings(true);
    try {
      await saveReceiptSettings({
        data: {
          company_name: receiptCompanyName.trim() || null,
          trade_name: receiptTradeName.trim() || null,
          logo_url: receiptLogoUrl.trim() || null,
          primary_color: receiptPrimaryColor,
          title_color: receiptTitleColor,
          accent_color: receiptAccentColor,
          footer_message: receiptFooterMessage.trim() || null,
          custom_message: receiptCustomMessage.trim() || null,
          cnpj: receiptCnpj.trim() || null,
          phone: receiptPhone.trim() || null,
          email: receiptEmail.trim() || null,
          website: receiptWebsite.trim() || null,
          address: receiptAddress.trim() || null,
        },
      });
      toast.success("Configurações de recibo salvas com sucesso!");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao salvar configurações do recibo.");
    } finally {
      setSavingReceiptSettings(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Format validation
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Formato inválido. Apenas PNG, JPG ou WEBP são permitidos.");
      return;
    }

    // 2. Size validation (max 2MB)
    const maxSizeBytes = 2 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      toast.error("O arquivo excedeu o limite máximo de 2MB.");
      return;
    }

    // 3. Upload to Supabase Storage
    setUploadingLogo(true);
    toast.loading("Enviando logotipo...", { id: "receipt-logo-upload" });
    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `${userId}/${Date.now()}.${fileExt}`;

      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from("receipt-logos")
        .upload(filePath, file, {
          upsert: true,
          cacheControl: "3600"
        });

      if (uploadErr) {
        throw uploadErr;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("receipt-logos")
        .getPublicUrl(filePath);

      setReceiptLogoUrl(urlData.publicUrl);
      toast.success("Logotipo enviado com sucesso!", { id: "receipt-logo-upload" });
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao fazer upload do logotipo: " + (err.message || err), { id: "receipt-logo-upload" });
    } finally {
      setUploadingLogo(false);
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

        {/* Personalização de Recibos (Business Gated) */}
        <Card className="relative overflow-hidden p-6 border-slate-200">
          <div className="flex items-center justify-between border-b pb-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" /> Personalização de Recibos
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Personalize a identidade visual, dados corporativos e modelos de mensagens do recibo emitido.
              </p>
            </div>
            {!isBusiness && (
              <Badge variant="outline" className="border-amber-500/20 bg-amber-500/10 text-amber-600 gap-1 font-semibold">
                <Lock className="h-3 w-3" /> Plano Business
              </Badge>
            )}
          </div>

          <div className={!isBusiness ? "opacity-30 pointer-events-none filter blur-[1.5px]" : ""}>
            <div className="grid gap-6 lg:grid-cols-12">
              
              {/* Form Settings */}
              <div className="lg:col-span-7 space-y-5">
                
                {/* Logo & Identity */}
                <div className="space-y-4 border rounded-xl p-4 bg-card">
                  <h3 className="text-sm font-semibold border-b pb-2">Identidade Visual</h3>
                  
                  <div className="space-y-1.5">
                    <Label>Logotipo da Empresa</Label>
                    <div className="flex items-center gap-3">
                      <Input
                        type="file"
                        accept="image/png, image/jpeg, image/jpg, image/webp"
                        onChange={handleLogoUpload}
                        disabled={!isBusiness || uploadingLogo}
                        className="cursor-pointer font-medium text-xs text-muted-foreground"
                      />
                    </div>
                    {receiptLogoUrl ? (
                      <p className="text-[10px] text-muted-foreground truncate">
                        Logotipo carregado: <a href={receiptLogoUrl} target="_blank" rel="noopener noreferrer" className="underline text-primary hover:text-primary/80 font-mono">{receiptLogoUrl}</a>
                      </p>
                    ) : (
                      <p className="text-[10px] text-muted-foreground">PNG, JPG, JPEG ou WEBP de até 2MB.</p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Razão Social</Label>
                      <Input
                        placeholder="Minha Empresa Ltda"
                        value={receiptCompanyName}
                        onChange={(e) => setReceiptCompanyName(e.target.value)}
                        disabled={!isBusiness}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Nome Fantasia (opcional)</Label>
                      <Input
                        placeholder="Nome Fantasia"
                        value={receiptTradeName}
                        onChange={(e) => setReceiptTradeName(e.target.value)}
                        disabled={!isBusiness}
                      />
                    </div>
                  </div>
                </div>

                {/* Corporate Info */}
                <div className="space-y-4 border rounded-xl p-4 bg-card">
                  <h3 className="text-sm font-semibold border-b pb-2">Informações da Empresa</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>CNPJ (opcional)</Label>
                      <Input
                        placeholder="00.000.000/0001-00"
                        value={receiptCnpj}
                        onChange={(e) => setReceiptCnpj(e.target.value)}
                        disabled={!isBusiness}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Telefone</Label>
                      <Input
                        placeholder="(11) 99999-9999"
                        value={receiptPhone}
                        onChange={(e) => setReceiptPhone(e.target.value)}
                        disabled={!isBusiness}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>E-mail</Label>
                      <Input
                        type="email"
                        placeholder="contato@empresa.com"
                        value={receiptEmail}
                        onChange={(e) => setReceiptEmail(e.target.value)}
                        disabled={!isBusiness}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Site</Label>
                      <Input
                        placeholder="www.empresa.com"
                        value={receiptWebsite}
                        onChange={(e) => setReceiptWebsite(e.target.value)}
                        disabled={!isBusiness}
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Endereço Completo</Label>
                      <Input
                        placeholder="Av. Paulista, 1000 - São Paulo/SP"
                        value={receiptAddress}
                        onChange={(e) => setReceiptAddress(e.target.value)}
                        disabled={!isBusiness}
                      />
                    </div>
                  </div>
                </div>

                {/* Dynamic Colors */}
                <div className="space-y-4 border rounded-xl p-4 bg-card">
                  <h3 className="text-sm font-semibold border-b pb-2">Aparência & Cores</h3>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label>Cor Principal</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-8 w-8 cursor-pointer rounded-lg border border-input bg-transparent"
                          value={receiptPrimaryColor}
                          onChange={(e) => setReceiptPrimaryColor(e.target.value)}
                          disabled={!isBusiness}
                        />
                        <Input
                          type="text"
                          className="font-mono text-xs h-8"
                          value={receiptPrimaryColor}
                          onChange={(e) => setReceiptPrimaryColor(e.target.value)}
                          disabled={!isBusiness}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Cor dos Títulos</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-8 w-8 cursor-pointer rounded-lg border border-input bg-transparent"
                          value={receiptTitleColor}
                          onChange={(e) => setReceiptTitleColor(e.target.value)}
                          disabled={!isBusiness}
                        />
                        <Input
                          type="text"
                          className="font-mono text-xs h-8"
                          value={receiptTitleColor}
                          onChange={(e) => setReceiptTitleColor(e.target.value)}
                          disabled={!isBusiness}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Cor de Destaque</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-8 w-8 cursor-pointer rounded-lg border border-input bg-transparent"
                          value={receiptAccentColor}
                          onChange={(e) => setReceiptAccentColor(e.target.value)}
                          disabled={!isBusiness}
                        />
                        <Input
                          type="text"
                          className="font-mono text-xs h-8"
                          value={receiptAccentColor}
                          onChange={(e) => setReceiptAccentColor(e.target.value)}
                          disabled={!isBusiness}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Templates Messages & Footer */}
                <div className="space-y-4 border rounded-xl p-4 bg-card">
                  <h3 className="text-sm font-semibold border-b pb-2">Conteúdo & WhatsApp</h3>
                  
                  <div className="space-y-1.5">
                    <Label>Rodapé Personalizado do Recibo</Label>
                    <Textarea
                      rows={2}
                      placeholder="Obrigado pela preferência! Em caso de dúvidas entre em contato conosco."
                      value={receiptFooterMessage}
                      onChange={(e) => setReceiptFooterMessage(e.target.value)}
                      disabled={!isBusiness}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Mensagem WhatsApp Customizada</Label>
                    <Textarea
                      rows={4}
                      placeholder="Olá {{cliente_nome}}! Segue seu recibo..."
                      value={receiptCustomMessage}
                      onChange={(e) => setReceiptCustomMessage(e.target.value)}
                      disabled={!isBusiness}
                    />
                    <p className="text-[10px] text-muted-foreground leading-relaxed mt-1">
                      Variáveis aceitas: <code className="bg-muted px-1 py-0.5 rounded font-mono text-[9px] font-semibold text-primary">{"{{cliente_nome}}"}</code>, <code className="bg-muted px-1 py-0.5 rounded font-mono text-[9px] font-semibold text-primary">{"{{valor}}"}</code>, <code className="bg-muted px-1 py-0.5 rounded font-mono text-[9px] font-semibold text-primary">{"{{descricao}}"}</code>, <code className="bg-muted px-1 py-0.5 rounded font-mono text-[9px] font-semibold text-primary">{"{{data}}"}</code>, <code className="bg-muted px-1 py-0.5 rounded font-mono text-[9px] font-semibold text-primary">{"{{hora}}"}</code>, <code className="bg-muted px-1 py-0.5 rounded font-mono text-[9px] font-semibold text-primary">{"{{empresa}}"}</code>.
                    </p>
                  </div>
                </div>

              </div>

              {/* Real-time Preview */}
              <div className="lg:col-span-5 space-y-5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Pré-visualização do Recibo (Tempo Real)</span>
                
                {/* Receipt Card Mock */}
                <div className="border rounded-2xl bg-card p-5 shadow-elegant relative overflow-hidden text-sm">
                  {/* Decorative primary color bar */}
                  <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: receiptPrimaryColor }} />
                  
                  {/* Mock Emitter Header */}
                  <div className="flex justify-between items-center border-b pb-4 mb-4">
                    {receiptLogoUrl ? (
                      <img src={receiptLogoUrl} alt="Logo Preview" className="h-6 max-w-[120px] object-contain" />
                    ) : (
                      <div className="flex items-center gap-1.5 font-bold font-display text-xs">
                        <div className="h-5 w-5 rounded gradient-primary flex items-center justify-center text-white text-[10px]">RP</div>
                        <span>RecebifyPay</span>
                      </div>
                    )}
                    <Badge className="border-0 font-medium inline-flex items-center gap-1 text-[10px] px-2 py-0" style={{ backgroundColor: `${receiptPrimaryColor}15`, color: receiptPrimaryColor }}>
                      <span className="h-1 w-1 rounded-full animate-pulse" style={{ backgroundColor: receiptPrimaryColor }} />
                      PAGO
                    </Badge>
                  </div>

                  {/* Mock Emitter info */}
                  <div className="text-center py-2 flex flex-col items-center">
                    <div className="h-10 w-10 rounded-full flex items-center justify-center mb-2" style={{ backgroundColor: `${receiptPrimaryColor}10`, color: receiptPrimaryColor }}>
                      <CheckCircle2 className="h-6 w-6" style={{ color: receiptPrimaryColor }} />
                    </div>
                    <h4 className="font-extrabold text-foreground truncate max-w-full" style={{ color: receiptTitleColor }}>
                      {receiptTradeName || receiptCompanyName || "Sua Empresa"}
                    </h4>
                    <p className="text-[10px] text-muted-foreground">Recibo de Pagamento Confirmado</p>
                    <h3 className="text-xl font-black mt-2" style={{ color: receiptPrimaryColor }}>
                      R$ 350,00
                    </h3>
                  </div>

                  <hr className="my-4 border-t border-border border-dashed" />

                  {/* Mock Details */}
                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider" style={{ color: receiptAccentColor }}>Detalhamento</p>
                    
                    <div className="grid grid-cols-2 gap-2 text-xs bg-muted/30 p-3 rounded-lg">
                      <div>
                        <span className="text-[9px] text-muted-foreground block font-semibold uppercase tracking-wider">Cliente</span>
                        <span className="font-semibold text-foreground">João da Silva</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-muted-foreground block font-semibold uppercase tracking-wider">Forma</span>
                        <span className="font-semibold text-foreground">Pix</span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[9px] text-muted-foreground block font-semibold uppercase tracking-wider">Emissão</span>
                        <span className="font-semibold text-foreground">02/07/2026 às 14:37</span>
                      </div>
                    </div>

                    <div className="bg-muted/30 p-3 rounded-lg text-xs">
                      <span className="text-[9px] text-muted-foreground block font-semibold uppercase tracking-wider">Descrição do Serviço</span>
                      <span className="font-medium text-foreground">Consultoria Financeira</span>
                    </div>

                    {/* Mock Corporate */}
                    {(receiptCnpj || receiptPhone || receiptEmail || receiptWebsite || receiptAddress) && (
                      <div className="bg-muted/30 p-3 rounded-lg text-[10px] space-y-1 border border-dashed">
                        <span className="text-[9px] text-muted-foreground block font-semibold uppercase tracking-wider">Emissor</span>
                        {receiptCnpj && <p className="text-foreground"><span className="text-muted-foreground">CNPJ:</span> {receiptCnpj}</p>}
                        {receiptPhone && <p className="text-foreground"><span className="text-muted-foreground">Tel:</span> {receiptPhone}</p>}
                        {receiptEmail && <p className="text-foreground"><span className="text-muted-foreground">E-mail:</span> {receiptEmail}</p>}
                        {receiptWebsite && <p className="text-foreground"><span className="text-muted-foreground">Site:</span> {receiptWebsite}</p>}
                        {receiptAddress && <p className="text-foreground"><span className="text-muted-foreground">Endereço:</span> {receiptAddress}</p>}
                      </div>
                    )}
                  </div>

                  <hr className="my-4 border-t border-border" />

                  {/* Mock Footer */}
                  <div className="text-center text-[10px]">
                    <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
                      {receiptFooterMessage || "Obrigado pela preferência! Em caso de dúvidas entre em contato conosco."}
                    </p>
                    <p className="text-[8px] text-muted-foreground/60 mt-1.5">
                      Chave Autenticidade: 5f4688cd-81c5-4783-af73-0f537d4ecc05
                    </p>
                  </div>
                </div>

                {/* WhatsApp Message Bubble Mock */}
                <div className="border rounded-2xl bg-[#e5ddd5]/45 dark:bg-[#0b141a]/45 p-4 text-xs">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block mb-2">Mensagem WhatsApp</span>
                  <div className="bg-white dark:bg-[#202c33] rounded-2xl rounded-tl-none p-3 text-foreground shadow-soft whitespace-pre-line leading-relaxed max-w-[280px]">
                    {(() => {
                      let template = receiptCustomMessage || "Olá {{cliente_nome}}!\n\nRecebemos seu pagamento com sucesso.\n\nSegue abaixo seu recibo.\n\nMuito obrigado pela confiança!";
                      template = template.replace(/\{\{cliente_nome\}\}/g, "João da Silva");
                      template = template.replace(/\{\{valor\}\}/g, "R$ 350,00");
                      template = template.replace(/\{\{descricao\}\}/g, "Consultoria Financeira");
                      template = template.replace(/\{\{data\}\}/g, "02/07/2026");
                      template = template.replace(/\{\{hora\}\}/g, "14:37");
                      template = template.replace(/\{\{empresa\}\}/g, receiptTradeName || receiptCompanyName || "Sua Empresa");

                      return `${template}\n\n━━━━━━━━━━━━━━━━━━\n\n🧾 *DETALHES DO RECIBO*\n\nRecibo: *REC-2026-000001*\nCliente: *João da Silva*\nDescrição: *Consultoria Financeira*\nValor: *R$ 350,00*\nData/Hora: *02/07/2026 às 14:37*\n\nVisualizar completo:\nhttps://recebifypay.site/recibo/uuid\n\n━━━━━━━━━━━━━━━━━━\n\n${receiptFooterMessage || "Obrigado pela preferência!"}\n\nEste recibo foi gerado automaticamente pelo Recebify Pay.`;
                    })()}
                  </div>
                </div>

              </div>

            </div>

            {/* Save Button */}
            <div className="mt-6 flex justify-end">
              <Button
                disabled={!isBusiness || savingReceiptSettings || uploadingLogo}
                onClick={handleSaveReceiptSettings}
                className="gradient-primary text-primary-foreground shadow-soft"
              >
                {savingReceiptSettings ? "Salvando..." : "Salvar Configurações do Recibo"}
              </Button>
            </div>

          </div>

          {!isBusiness && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/20 backdrop-blur-xs p-6 text-center">
              <div className="rounded-full bg-primary/10 p-3 text-primary mb-3">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-semibold">Personalização de Recibos Bloqueada</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Apenas clientes no plano Business podem personalizar logotipo, dados corporativos, cores e rodapé de recibos.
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
          setPairingCode(null);
          setIsPairingMode(false);
          setRequestingPairing(false);
          setShowQrFirst(false);
          setIsTutorialExpanded(false);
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
            ) : (whatsappStatus === "connecting" && showQrFirst && !whatsappQr) ? (
              <div className="space-y-3 py-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                <p className="text-sm font-medium">Estabelecendo conexão...</p>
                <p className="text-xs text-muted-foreground">Aguarde enquanto autenticamos o aparelho.</p>
              </div>
            ) : (
              <div className="space-y-4 w-full text-left px-1">
                {whatsappError && (
                  <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-lg border border-destructive/20 font-medium mb-3 text-center">
                    {whatsappError}
                  </div>
                )}

                {!isPairingMode && !showQrFirst ? (
                  <div className="space-y-4 text-center">
                    <p className="text-xs text-muted-foreground">
                      Escolha o método de conexão para o seu WhatsApp. O código de pareamento é recomendado caso você esteja usando apenas o seu celular.
                    </p>
                    <div className="grid grid-cols-1 gap-3 pt-2">
                      <Button
                        onClick={() => {
                          setIsPairingMode(true);
                          setPairingPhone(phone || profile?.phone || "");
                        }}
                        className="gradient-primary text-white font-bold h-11 flex items-center justify-center gap-2 cursor-pointer shadow-soft text-xs"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Conectar com Número (Pairing Code)
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowQrFirst(true);
                          setWhatsappError(null);
                        }}
                        className="border-border hover:bg-secondary/40 font-medium h-11 flex items-center justify-center gap-2 cursor-pointer text-xs"
                      >
                        <QrCode className="h-4 w-4" />
                        Conectar com QR Code
                      </Button>
                    </div>
                  </div>
                ) : isPairingMode ? (
                  <div className="space-y-4">
                    {!pairingCode ? (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="pairing-phone">Número do WhatsApp (com DDD)</Label>
                          <Input
                            id="pairing-phone"
                            placeholder="Ex: (11) 99999-9999"
                            value={pairingPhone}
                            onChange={(e) => setPairingPhone(e.target.value)}
                            disabled={requestingPairing}
                          />
                          <p className="text-[10px] text-muted-foreground">
                            Digite o número com DDD. Apenas números brasileiros são suportados.
                          </p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button
                            variant="ghost"
                            onClick={() => {
                              setIsPairingMode(false);
                              setWhatsappError(null);
                            }}
                            className="flex-1 text-xs border border-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            disabled={requestingPairing}
                          >
                            Voltar
                          </Button>
                          <Button
                            onClick={handleGeneratePairingCode}
                            disabled={requestingPairing || !pairingPhone.trim()}
                            className="gradient-primary text-white font-bold flex-1 shadow-soft text-xs"
                          >
                            {requestingPairing ? (
                              <div className="flex items-center gap-1.5 justify-center">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Gerando...
                              </div>
                            ) : (
                              "Gerar Código"
                            )}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-5 text-center">
                        <p className="text-xs text-muted-foreground">
                          Digite o código abaixo no WhatsApp do seu celular:
                        </p>
                        
                        <div className="py-4 px-6 bg-zinc-100 dark:bg-zinc-900 border rounded-2xl max-w-xs mx-auto">
                          <span className="font-mono text-3xl font-black tracking-[0.2em] text-primary select-all">
                            {pairingCode}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsTutorialExpanded(!isTutorialExpanded)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setIsTutorialExpanded(!isTutorialExpanded);
                            }
                          }}
                          aria-expanded={isTutorialExpanded}
                          aria-controls="pairing-tutorial"
                          className="w-full flex items-center justify-between p-3.5 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/50 dark:bg-zinc-900/30 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 cursor-pointer transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shadow-xs font-sans text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-[#10b981]">
                              <MessageCircle className="h-4.5 w-4.5" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-foreground font-display">
                                Não sabe conectar usando Código?
                              </h4>
                              <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                                Clique aqui para ver como conectar utilizando o código de pareamento.
                              </p>
                            </div>
                          </div>
                          {isTutorialExpanded ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200" />
                          )}
                        </button>

                        {/* Collapsible Accordion Content */}
                        <div
                          id="pairing-tutorial"
                          role="region"
                          className={`transition-all duration-300 ease-in-out overflow-hidden text-left ${
                            isTutorialExpanded ? "max-h-[500px] opacity-100 mt-2" : "max-h-0 opacity-0"
                          }`}
                        >
                          <div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/20 dark:bg-zinc-900/10 space-y-3.5 text-xs text-muted-foreground leading-relaxed">
                            <p className="font-bold text-foreground text-[10px] uppercase tracking-wider font-display">
                              Como conectar
                            </p>
                            <ol className="list-decimal list-inside space-y-2 text-zinc-600 dark:text-zinc-400 font-medium">
                              <li>
                                Abra o <span className="text-foreground">WhatsApp</span> no celular.
                              </li>
                              <li>
                                Toque em <span className="text-foreground">Configurações → Aparelhos conectados</span> (Android e iPhone).
                              </li>
                              <li>
                                Toque em <span className="text-foreground">Conectar um aparelho</span>.
                              </li>
                              <li>
                                Escolha <span className="text-foreground">Conectar com número de telefone</span> (em vez de QR Code).
                              </li>
                              <li>
                                Digite o código gerado pelo <span className="text-foreground">Recebify Pay</span>.
                              </li>
                            </ol>
                            
                            {/* Green Box */}
                            <div className="p-3 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 rounded-lg border border-emerald-500/20 text-[11px] font-semibold">
                              ✅ Após confirmar o código no WhatsApp, a conexão será realizada automaticamente.
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 flex flex-col gap-2">
                          <div className="flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground animate-pulse">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Aguardando pareamento no celular...
                          </div>
                          <Button
                            variant="ghost"
                            onClick={() => {
                              setPairingCode(null);
                              setIsPairingMode(false);
                              setWhatsappError(null);
                            }}
                            className="text-xs text-muted-foreground hover:text-foreground mt-2"
                          >
                            Cancelar e Voltar
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4 w-full text-center">
                    <div className="text-xs text-muted-foreground px-2">
                      Abra o WhatsApp no seu celular, vá em <strong>Aparelhos conectados</strong> &gt; <strong>Conectar um aparelho</strong> e aponte a câmera para o QR Code abaixo.
                    </div>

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

                    <Button
                      variant="ghost"
                      onClick={() => {
                        setShowQrFirst(false);
                        setWhatsappQr(null);
                        setWhatsappError(null);
                      }}
                      className="text-xs text-muted-foreground hover:text-foreground w-full"
                    >
                      Voltar para opções
                    </Button>
                  </div>
                )}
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
