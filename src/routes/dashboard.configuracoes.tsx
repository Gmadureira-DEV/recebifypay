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
import { CheckCircle2, MessageCircle, CreditCard, QrCode, Users, Lock, Trash2, Palette, Loader2, Receipt } from "lucide-react";
import { WhatsAppConnectionPanel } from "@/components/dashboard/WhatsAppConnectionPanel";
import { MultiWhatsAppManager } from "@/components/dashboard/MultiWhatsAppManager";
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
  saveCustomPaymentPageServerFn,
  saveMessageTemplateServerFn,
} from "@/lib/company";
import { getReceiptSettingsServerFn, saveReceiptSettingsServerFn } from "@/lib/receipts";
import { canAccessFeatureClient } from "@/lib/gating";
import { validatePixKey } from "@/lib/pix-validation";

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
  const [activeTab, setActiveTab] = useState<"perfil" | "pix" | "whatsapp" | "recibos" | "equipe" | "fatura">("perfil");

  // WhatsApp connection modal state
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);



  // Company settings states
  const getCompanySettings = useServerFn(getCompanySettingsServerFn);
  const saveCompanySettings = useServerFn(saveCompanySettingsServerFn);
  const getTeamMembers = useServerFn(getTeamMembersServerFn);
  const addTeamMember = useServerFn(addTeamMemberServerFn);
  const removeTeamMember = useServerFn(removeTeamMemberServerFn);
  const getCustomPaymentPage = useServerFn(getCustomPaymentPageServerFn);
  const saveCustomPaymentPage = useServerFn(saveCustomPaymentPageServerFn);
  const getReceiptSettings = useServerFn(getReceiptSettingsServerFn);
  const saveReceiptSettings = useServerFn(saveReceiptSettingsServerFn);
  const saveMessageTemplate = useServerFn(saveMessageTemplateServerFn);

  const [companyName, setCompanyName] = useState("");
  const [pixReceiverName, setPixReceiverName] = useState("");
  const [pixKeyType, setPixKeyType] = useState("cpf");
  const [newPixKey, setNewPixKey] = useState("");
  const [savingCompany, setSavingCompany] = useState(false);

  // Gating & Business features check
  const isPro = canAccessFeatureClient(profile, "custom_templates");
  const isBusiness = canAccessFeatureClient(profile, "team_system");

  // Team management states
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "staff">("staff");
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [customCompanyName, setCustomCompanyName] = useState("");
  const [customLogoUrl, setCustomLogoUrl] = useState("");
  const [customThemeColor, setCustomThemeColor] = useState("#000000");
  const [customLayout, setCustomLayout] = useState("classic");
  const [savingCustomPaymentPage, setSavingCustomPaymentPage] = useState(false);

  // Custom Receipt settings states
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
    if (!profile) return;
    setDisplayName((prev) => prev || profile.display_name || "");
    setEmail((prev) => prev || profile.email || user?.email || "");
    setBusinessName((prev) => prev || profile.company_name || profile.business_name || "");
    setPhone((prev) => prev || profile.phone || "");
    setPixKey((prev) => prev || profile.pix_key || profile.pix_key_value || "");
    setDefaultMessageTemplate((prev) => prev || profile.default_message_template || "");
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
  }, [userId, isBusiness, profile?.email, profile?.company_name, profile?.business_name]);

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
    // Save basic profile fields (display_name, email, business_name, phone, pix_key)
    // These are not plan-gated — all users can update their own profile fields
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
        // NOTE: default_message_template is intentionally NOT saved here.
        // It is saved separately via saveMessageTemplateServerFn which validates the plan.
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

  const saveTemplate = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      // SECURITY: Template saved via server function that validates custom_templates plan
      await saveMessageTemplate({ data: { template: defaultMessageTemplate } });
      await refreshProfile();
      toast.success("Template de mensagem salvo com sucesso!");
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar template. Verifique seu plano.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCompanySettings = async () => {
    if (!userId) return;
    if (!companyName.trim()) return toast.error("Nome da empresa é obrigatório.");
    if (!pixReceiverName.trim()) return toast.error("Favorecido é obrigatório.");
    if (!pixKeyType.trim()) return toast.error("Tipo da chave PIX é obrigatório.");
    if (!newPixKey.trim()) return toast.error("Chave PIX é obrigatória.");

    const pixCheck = validatePixKey(pixKeyType, newPixKey);
    if (!pixCheck.valid) {
      return toast.error(pixCheck.message || "Chave Pix inválida. Verifique os dados digitados.");
    }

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
    <main className="rp-main">
      {/* Page Header */}
      <div>
        <h2 style={{ fontSize: "1.45rem", fontWeight: 700, marginBottom: 6 }}>Configurações</h2>
        <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>Ajuste suas conexões, dados de faturamento e preferências.</p>
      </div>

      {/* Setup Progress Bar */}
      <div className="card" style={{ background: "white", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12, marginTop: 16, marginBottom: 16, borderColor: "rgba(16, 185, 129, 0.15)", boxShadow: "var(--shadow-sm)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--fg-color)" }}>
            Ativação da Conta: <span style={{ color: "var(--primary-color)" }}>{profile?.whatsapp_connected ? "Concluída (100%)" : "3 de 4 etapas concluídas (75%)"}</span>
          </span>
          {!profile?.whatsapp_connected && (
            <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: "0.78rem" }}>
              <span style={{ color: "var(--fg-light)" }}>Etapa pendente:</span>
              <button onClick={() => setActiveTab("whatsapp")} style={{ background: "none", border: "none", color: "var(--primary-color)", fontWeight: 700, textDecoration: "underline", cursor: "pointer", padding: 0 }}>
                Parear WhatsApp API
              </button>
            </div>
          )}
        </div>
        <div style={{ width: "100%", height: 6, backgroundColor: "#e7e5e4", borderRadius: 9999, overflow: "hidden" }}>
          <div style={{ width: profile?.whatsapp_connected ? "100%" : "75%", backgroundColor: "var(--primary-color)", height: "100%", borderRadius: 9999 }} />
        </div>
      </div>

      {/* Tab View layout */}
      <div className="card animate-fade-up bg-white p-4 md:p-8 flex flex-col md:flex-row gap-6 min-h-[550px] w-full border border-panel-border shadow-sm rounded-2xl">
        {/* Left Tab selectors */}
        <div className="tabs-nav-box flex flex-row md:flex-col overflow-x-auto whitespace-nowrap md:whitespace-normal pb-3 md:pb-0 md:pr-4 border-b md:border-b-0 md:border-r border-panel-border w-full md:w-56 shrink-0 gap-1.5 scrollbar-none">
          <div onClick={() => setActiveTab("perfil")} className={`tab-link-item ${activeTab === "perfil" ? "active" : ""}`}>Meu Perfil</div>
          <div onClick={() => setActiveTab("pix")} className={`tab-link-item ${activeTab === "pix" ? "active" : ""}`}>Chave Pix</div>
          <div onClick={() => setActiveTab("whatsapp")} className={`tab-link-item ${activeTab === "whatsapp" ? "active" : ""}`}>WhatsApp API</div>
          <div onClick={() => setActiveTab("recibos")} className={`tab-link-item ${activeTab === "recibos" ? "active" : ""}`}>Recibos PDF</div>
          <div onClick={() => setActiveTab("equipe")} className={`tab-link-item ${activeTab === "equipe" ? "active" : ""}`}>Gestão de Equipe</div>
          <div onClick={() => setActiveTab("fatura")} className={`tab-link-item ${activeTab === "fatura" ? "active" : ""}`}>Página de Pagamento</div>
        </div>

        {/* Tab 1: Meu Perfil */}
        <div className={`tab-pane flex-1 w-full ${activeTab === "perfil" ? "active" : ""}`}>
          <div className="pb-4 mb-6 border-b border-panel-border">
            <h3 className="text-lg font-bold font-display text-foreground">Meu Perfil</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Gerencie suas informações cadastrais básicas e contatos do proprietário.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-name">Nome Completo</label>
                  <input type="text" id="prof-name" className="form-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Seu nome" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-email">E-mail Cadastrado</label>
                  <input type="email" id="prof-email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-business">Empresa (Nome do Negócio)</label>
                  <input type="text" id="prof-business" className="form-input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Nome do negócio" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-phone">WhatsApp Principal</label>
                  <input type="text" id="prof-phone" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-9999" />
                </div>
              </div>
              <button onClick={save} disabled={saving} className="btn btn-primary font-bold shadow-soft text-xs mt-2 cursor-pointer">
                {saving ? "Salvando..." : "Salvar Alterações"}
              </button>
            </div>

            {/* Side Info Box */}
            <div className="p-4 bg-muted/30 rounded-xl border border-panel-border space-y-3 h-fit text-xs text-muted-foreground">
              <h4 className="font-bold text-foreground flex items-center gap-2">
                💡 Dica de Perfil
              </h4>
              <p>Mantenha o nome da empresa e o WhatsApp cadastrados atualizados. Essas informações são apresentadas nos comprovantes enviados aos clientes.</p>
            </div>
          </div>
        </div>

        {/* Tab 2: Chave Pix */}
        <div className={`tab-pane flex-1 w-full ${activeTab === "pix" ? "active" : ""}`}>
          <div className="pb-4 mb-6 border-b border-panel-border">
            <h3 className="text-lg font-bold font-display text-foreground">Dados da Conta Pix (PIX Manual)</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Configure os dados da sua conta Pix para gerar os códigos e QR Codes nas cobranças dos seus clientes.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label" htmlFor="company-name">Nome da Empresa (exibido na cobrança)</label>
                  <input type="text" id="company-name" className="form-input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Minha Empresa Ltda" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="pix-receiver">Favorecido (Recebedor do PIX)</label>
                  <input type="text" id="pix-receiver" className="form-input" value={pixReceiverName} onChange={(e) => setPixReceiverName(e.target.value)} placeholder="Nome completo do beneficiário" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label" htmlFor="pix-key-type">Tipo da Chave PIX</label>
                  <select id="pix-key-type" className="form-input bg-white" value={pixKeyType} onChange={(e) => setPixKeyType(e.target.value)}>
                    <option value="cnpj">CNPJ</option>
                    <option value="cpf">CPF</option>
                    <option value="phone">Celular</option>
                    <option value="email">E-mail</option>
                    <option value="random">Chave Aleatória</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-pix-key">Chave PIX</label>
                  <input type="text" id="new-pix-key" className="form-input" value={newPixKey} onChange={(e) => setNewPixKey(e.target.value)} placeholder="Sua chave PIX" />
                </div>
              </div>
              <button onClick={handleSaveCompanySettings} disabled={savingCompany} className="btn btn-primary font-bold shadow-soft text-xs mt-2 cursor-pointer">
                {savingCompany ? "Salvando..." : "Salvar Chave Pix"}
              </button>
            </div>

            {/* Side Info Box */}
            <div className="p-4 bg-muted/30 rounded-xl border border-panel-border space-y-3 h-fit text-xs text-muted-foreground">
              <h4 className="font-bold text-foreground flex items-center gap-2">
                🔒 Segurança da Chave Pix
              </h4>
              <p>O Pix é processado diretamente na sua conta bancária sem intermediação de custódia. Certifique-se de que a chave digitada está exatamente igual ao banco.</p>
            </div>
          </div>
        </div>

        {/* Tab 3: WhatsApp API */}
        <div className={`tab-pane flex-1 w-full ${activeTab === "whatsapp" ? "active" : ""}`}>
          <div className="pb-4 mb-6 border-b border-panel-border">
            <h3 className="text-lg font-bold font-display text-foreground">WhatsApp API & Conexões</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Conecte e gerencie as contas de WhatsApp da sua empresa para o disparo automático de cobranças.</p>
          </div>

          <div className="space-y-6">
            <MultiWhatsAppManager
              profile={profile}
              onRefreshProfile={refreshProfile}
            />

            <hr className="border-border/60 my-6" />

            <div className="relative">
              {!isPro && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 backdrop-blur-xs p-6 text-center z-20 rounded-xl">
                  <div className="rounded-full bg-primary/10 p-3 text-primary mb-3">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-base font-semibold">Template Personalizado Bloqueado</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                    Templates de mensagem customizados são exclusivos dos planos Pro e Business.
                  </p>
                  <button onClick={() => navigate({ to: "/planos" })} className="btn btn-primary font-semibold shadow-soft text-xs">
                    Fazer Upgrade para Pro
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4" style={{ opacity: isPro ? 1 : 0.25, pointerEvents: isPro ? "auto" : "none" }}>
                  <h4 className="text-sm font-bold text-foreground">Mensagem de Cobrança (WhatsApp)</h4>
                  <div className="form-group">
                    <label className="form-label" htmlFor="msg-template">Template da Mensagem</label>
                    <textarea
                      id="msg-template"
                      rows={6}
                      className="form-input font-sans text-xs leading-relaxed"
                      value={defaultMessageTemplate}
                      onChange={(e) => setDefaultMessageTemplate(e.target.value)}
                      placeholder={`Olá {{nome_cliente}}.\n\nAqui é {{company_name}}.\n\nIdentificamos uma cobrança pendente no valor de R$ {{valor}} com vencimento em {{vencimento}}.\n\nChave Pix: {{pix_key}}\nFavorecido: {{pix_receiver_name}}\n\nCaso já tenha efetuado o pagamento, desconsidere esta mensagem.\n\nAtenciosamente,\n{{company_name}}`}
                    />
                  </div>
                  <button onClick={saveTemplate} disabled={saving} className="btn btn-primary font-bold shadow-soft text-xs cursor-pointer">
                    {saving ? "Salvando..." : "Salvar Template de Mensagem"}
                  </button>
                </div>

                <div className="p-4 bg-muted/30 rounded-xl border border-panel-border space-y-3 h-fit text-xs text-muted-foreground">
                  <h4 className="font-bold text-foreground flex items-center gap-2">
                    💬 Variáveis Suportadas
                  </h4>
                  <p>Insira as tags dinâmicas no seu texto para personalizar o envio automático:</p>
                  <ul className="space-y-1 font-mono text-[11px] text-foreground">
                    <li>• <code className="bg-muted px-1 rounded">{"{{nome_cliente}}"}</code></li>
                    <li>• <code className="bg-muted px-1 rounded">{"{{company_name}}"}</code></li>
                    <li>• <code className="bg-muted px-1 rounded">{"{{valor}}"}</code></li>
                    <li>• <code className="bg-muted px-1 rounded">{"{{vencimento}}"}</code></li>
                    <li>• <code className="bg-muted px-1 rounded">{"{{pix_key}}"}</code></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab 4: Recibos PDF (Business Gated) */}
        <div className={`tab-pane flex-1 w-full ${activeTab === "recibos" ? "active" : ""} relative`}>
          {!isBusiness && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 backdrop-blur-xs p-6 text-center z-20 rounded-xl">
              <div className="rounded-full bg-primary/10 p-3 text-primary mb-3">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-semibold">Módulo de Recibos Bloqueado</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Apenas clientes no plano Business podem personalizar logotipo, dados corporativos e modelos de recibos.
              </p>
              <button onClick={() => navigate({ to: "/planos" })} className="btn btn-primary font-semibold shadow-soft text-xs">
                Fazer Upgrade para Business
              </button>
            </div>
          )}

          <div style={{ opacity: isBusiness ? 1 : 0.25, pointerEvents: isBusiness ? "auto" : "none" }}>
            <div className="pb-4 mb-6 border-b border-panel-border">
              <h3 className="text-lg font-bold font-display text-foreground">Personalização de Recibos</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Ajuste a identidade visual e dados cadastrais exibidos nos recibos e comprovantes em PDF.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Form Settings */}
              <div className="space-y-4">
                <div className="form-group">
                  <label className="form-label">Logotipo da Empresa</label>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                    className="form-input text-xs py-1.5"
                  />
                  {receiptLogoUrl && (
                    <span className="text-[11px] text-muted-foreground mt-1 block">
                      Enviado: <a href={receiptLogoUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">ver imagem</a>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label" htmlFor="receipt-name">Razão Social</label>
                    <input type="text" id="receipt-name" className="form-input" value={receiptCompanyName} onChange={(e) => setReceiptCompanyName(e.target.value)} placeholder="Minha Empresa Ltda" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="receipt-trade">Nome Fantasia (opcional)</label>
                    <input type="text" id="receipt-trade" className="form-input" value={receiptTradeName} onChange={(e) => setReceiptTradeName(e.target.value)} placeholder="Nome Fantasia" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label" htmlFor="receipt-cnpj">CNPJ (opcional)</label>
                    <input type="text" id="receipt-cnpj" className="form-input" value={receiptCnpj} onChange={(e) => setReceiptCnpj(e.target.value)} placeholder="00.000.000/0001-00" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="receipt-phone">Telefone</label>
                    <input type="text" id="receipt-phone" className="form-input" value={receiptPhone} onChange={(e) => setReceiptPhone(e.target.value)} placeholder="(11) 99999-9999" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label" htmlFor="receipt-email">E-mail</label>
                    <input type="email" id="receipt-email" className="form-input" value={receiptEmail} onChange={(e) => setReceiptEmail(e.target.value)} placeholder="contato@empresa.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="receipt-website">Site</label>
                    <input type="text" id="receipt-website" className="form-input" value={receiptWebsite} onChange={(e) => setReceiptWebsite(e.target.value)} placeholder="www.empresa.com" />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="receipt-addr">Endereço Completo</label>
                  <input type="text" id="receipt-addr" className="form-input" value={receiptAddress} onChange={(e) => setReceiptAddress(e.target.value)} placeholder="Av. Paulista, 1000 - São Paulo/SP" />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="form-group">
                    <label className="form-label text-[11px]">Cor Principal</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={receiptPrimaryColor} onChange={(e) => setReceiptPrimaryColor(e.target.value)} className="w-8 h-8 rounded border-0 cursor-pointer p-0" />
                      <input type="text" className="form-input font-mono text-[11px] p-1" value={receiptPrimaryColor} onChange={(e) => setReceiptPrimaryColor(e.target.value)} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label text-[11px]">Cor Títulos</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={receiptTitleColor} onChange={(e) => setReceiptTitleColor(e.target.value)} className="w-8 h-8 rounded border-0 cursor-pointer p-0" />
                      <input type="text" className="form-input font-mono text-[11px] p-1" value={receiptTitleColor} onChange={(e) => setReceiptTitleColor(e.target.value)} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label text-[11px]">Destaque</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={receiptAccentColor} onChange={(e) => setReceiptAccentColor(e.target.value)} className="w-8 h-8 rounded border-0 cursor-pointer p-0" />
                      <input type="text" className="form-input font-mono text-[11px] p-1" value={receiptAccentColor} onChange={(e) => setReceiptAccentColor(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="receipt-footer">Rodapé do Recibo</label>
                  <textarea id="receipt-footer" rows={2} className="form-input" value={receiptFooterMessage} onChange={(e) => setReceiptFooterMessage(e.target.value)} placeholder="Obrigado pela preferência!" />
                </div>

                <button onClick={handleSaveReceiptSettings} disabled={savingReceiptSettings} className="btn btn-primary font-bold shadow-soft text-xs mt-2 cursor-pointer">
                  {savingReceiptSettings ? "Salvando..." : "Salvar Configurações"}
                </button>
              </div>

              {/* Real-time Preview Box */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Pré-visualização em Tempo Real</span>
                
                <div className="card bg-white p-6 border border-panel-border shadow-md rounded-2xl relative overflow-hidden space-y-4">
                  <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: receiptPrimaryColor }} />
                  
                  <div className="flex justify-between items-center pb-3 border-b border-panel-border">
                    {receiptLogoUrl ? (
                      <img src={receiptLogoUrl} alt="Logo" className="h-6 max-w-[120px] object-contain" />
                    ) : (
                      <strong className="text-xs font-bold" style={{ color: receiptTitleColor }}>{receiptTradeName || receiptCompanyName || "Sua Empresa"}</strong>
                    )}
                    <span className="badge badge-success text-[10px]"><span className="badge-dot" />PAGO</span>
                  </div>

                  <div className="text-center py-2">
                    <h4 className="text-base font-extrabold" style={{ color: receiptTitleColor }}>Recibo de Pagamento</h4>
                    <span className="text-[10px] text-muted-foreground">Comprovante Pix oficial</span>
                    <h3 className="text-2xl font-black mt-2" style={{ color: receiptPrimaryColor }}>R$ 350,00</h3>
                  </div>

                  <hr className="border-dashed border-panel-border my-2" />

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Cliente:</span>
                      <strong className="text-foreground">João da Silva</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Forma:</span>
                      <strong className="text-foreground">Pix</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Emissão:</span>
                      <strong className="text-foreground">18/07/2026 às 14:37</strong>
                    </div>
                  </div>

                  <div className="bg-muted/40 p-2.5 rounded-lg text-xs">
                    <span className="text-[10px] text-muted-foreground block">Serviço</span>
                    <strong className="text-foreground">Consultoria Financeira</strong>
                  </div>

                  <div className="text-center text-[11px] text-muted-foreground whitespace-pre-line pt-2">
                    {receiptFooterMessage || "Obrigado pela preferência! Em caso de dúvidas entre em contato conosco."}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab 5: Gestão de Equipe (Business Gated) */}
        <div className={`tab-pane flex-1 w-full ${activeTab === "equipe" ? "active" : ""} relative`}>
          {!isBusiness && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 backdrop-blur-xs p-6 text-center z-20 rounded-xl">
              <div className="rounded-full bg-primary/10 p-3 text-primary mb-3">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-semibold">Módulo de Equipe Bloqueado</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Apenas clientes no plano Business podem convidar funcionários e gerenciar permissões da equipe.
              </p>
              <button onClick={() => navigate({ to: "/planos" })} className="btn btn-primary font-semibold shadow-soft text-xs">
                Fazer Upgrade para Business
              </button>
            </div>
          )}

          <div style={{ opacity: isBusiness ? 1 : 0.25, pointerEvents: isBusiness ? "auto" : "none" }}>
            <div className="pb-4 mb-6 border-b border-panel-border">
              <h3 className="text-lg font-bold font-display text-foreground">Gestão de Equipe</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Adicione administradores ou funcionários para gerenciar suas cobranças conjuntamente.</p>
            </div>

            <div className="space-y-6">
              <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-3 items-end bg-muted/20 p-4 rounded-xl border border-panel-border">
                <div className="form-group flex-1 w-full">
                  <label className="form-label" htmlFor="team-email">E-mail do Membro</label>
                  <input type="email" id="team-email" className="form-input" placeholder="email@membro.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required={isBusiness} />
                </div>
                <div className="form-group w-full sm:w-56">
                  <label className="form-label" htmlFor="team-role">Cargo / Permissão</label>
                  <select id="team-role" className="form-input bg-white" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as any)}>
                    <option value="admin">Administrador (Total)</option>
                    <option value="staff">Funcionário (Visualização/Envio)</option>
                  </select>
                </div>
                <button type="submit" disabled={inviting || !inviteEmail} className="btn btn-primary font-bold shadow-soft text-xs h-10 w-full sm:w-auto cursor-pointer">
                  {inviting ? "Convidando..." : "Convidar"}
                </button>
              </form>

              <div>
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3">Membros Cadastrados</h4>
                <div className="border border-panel-border rounded-xl overflow-hidden divide-y divide-panel-border bg-white">
                  {loadingTeam ? (
                    <div className="p-6 text-center text-xs text-muted-foreground">Carregando equipe...</div>
                  ) : teamMembers.length === 0 ? (
                    <div className="p-6 text-center text-xs text-muted-foreground">Nenhum membro convidado ainda.</div>
                  ) : (
                    teamMembers.map((member) => {
                      const mEmail = member.profiles?.email || "—";
                      const mName = member.profiles?.display_name || "Membro";
                      return (
                        <div key={member.id} className="flex justify-between items-center p-4">
                          <div>
                            <strong className="text-sm font-semibold text-foreground">{mName}</strong>
                            <span className="text-xs text-muted-foreground block">{mEmail}</span>
                          </div>
                          <div className="flex gap-3 items-center">
                            <span className={`badge ${member.role === 'admin' ? 'badge-info' : 'badge-muted'}`}>
                              {member.role === "admin" ? "Admin" : "Staff"}
                            </span>
                            <button
                              onClick={() => handleRemoveMember(member.id)}
                              disabled={removingId === member.id}
                              className="btn btn-ghost btn-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                              title="Remover"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab 6: Página de Pagamento (Business Gated) */}
        <div className={`tab-pane flex-1 w-full ${activeTab === "fatura" ? "active" : ""} relative`}>
          {!isBusiness && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 backdrop-blur-xs p-6 text-center z-20 rounded-xl">
              <div className="rounded-full bg-primary/10 p-3 text-primary mb-3">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-semibold">Página de Pagamento Bloqueada</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Apenas clientes no plano Business podem personalizar logo, cores e layout de suas faturas.
              </p>
              <button onClick={() => navigate({ to: "/planos" })} className="btn btn-primary font-semibold shadow-soft text-xs">
                Fazer Upgrade para Business
              </button>
            </div>
          )}

          <div style={{ opacity: isBusiness ? 1 : 0.25, pointerEvents: isBusiness ? "auto" : "none" }}>
            <div className="pb-4 mb-6 border-b border-panel-border">
              <h3 className="text-lg font-bold font-display text-foreground">Página de Pagamento Personalizada</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Configure a página de cobrança que seu cliente acessará para realizar o pagamento Pix.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="form-group">
                  <label className="form-label" htmlFor="pay-company-name">Nome da Empresa (Página de Fatura)</label>
                  <input type="text" id="pay-company-name" className="form-input" value={customCompanyName} onChange={(e) => setCustomCompanyName(e.target.value)} placeholder="Minha Empresa Ltda" />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="pay-logo-url">URL do Logotipo da Empresa</label>
                  <input type="text" id="pay-logo-url" className="form-input" value={customLogoUrl} onChange={(e) => setCustomLogoUrl(e.target.value)} placeholder="https://suaempresa.com/logo.png" />
                  <span className="text-[10px] text-muted-foreground mt-1 block">Link direto da imagem do seu logotipo.</span>
                </div>

                <div className="form-group">
                  <label className="form-label">Cor de Destaque da Fatura</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={customThemeColor} onChange={(e) => setCustomThemeColor(e.target.value)} className="w-9 h-9 rounded border-0 cursor-pointer p-0" />
                    <input type="text" className="form-input font-mono text-xs" value={customThemeColor} onChange={(e) => setCustomThemeColor(e.target.value)} placeholder="#000000" />
                  </div>
                  <div className="flex gap-2 mt-2">
                    {["#6366F1", "#10B981", "#F43F5E", "#F59E0B", "#000000", "#2563EB"].map((color) => (
                      <button
                        key={color}
                        type="button"
                        className="w-6 h-6 rounded-full border border-panel-border cursor-pointer transition-transform hover:scale-110"
                        style={{ backgroundColor: color }}
                        onClick={() => setCustomThemeColor(color)}
                      />
                    ))}
                  </div>
                </div>

                <button onClick={handleSaveCustomPage} disabled={savingCustomPaymentPage} className="btn btn-primary font-bold shadow-soft text-xs mt-2 cursor-pointer">
                  {savingCustomPaymentPage ? "Salvando..." : "Salvar Configurações"}
                </button>
              </div>

              {/* Preview Box */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Pré-visualização da Fatura</span>
                <div className="card bg-muted/20 p-5 border border-panel-border rounded-2xl min-h-[300px] flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="flex items-center gap-2.5">
                      {customLogoUrl ? (
                        <img src={customLogoUrl} alt="Logo" className="h-7 max-w-[100px] object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                      ) : (
                        <div className="w-7 h-7 rounded-lg text-white flex items-center justify-center font-extrabold text-xs" style={{ backgroundColor: customThemeColor }}>
                          {(customCompanyName || "E")[0]?.toUpperCase() || "E"}
                        </div>
                      )}
                      <strong className="text-xs font-bold">{customCompanyName || "Sua Empresa"}</strong>
                    </div>

                    <div className="mt-5 pt-4 border-t border-panel-border space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Valor Cobrado:</span>
                        <strong className="text-foreground">R$ 150,00</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Vencimento:</span>
                        <strong className="text-foreground">15/06/2026</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center mt-6">
                    <div className="w-20 h-20 bg-white border border-panel-border rounded-lg flex items-center justify-center text-[10px] text-muted-foreground font-mono">
                      [ QR CODE ]
                    </div>
                    <button className="btn text-xs text-white font-bold w-full mt-3 py-2 rounded-lg" style={{ backgroundColor: customThemeColor }}>
                      Copiar Código Pix
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={whatsappModalOpen} onOpenChange={setWhatsappModalOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-base font-semibold">
              <MessageCircle className="h-5 w-5 text-primary" /> Conexão do WhatsApp
            </DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <WhatsAppConnectionPanel
              profile={profile}
              onRefreshProfile={refreshProfile}
              onStatusChange={(connected) => {
                if (connected) refreshProfile();
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
