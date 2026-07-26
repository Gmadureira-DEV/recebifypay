import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { WhatsAppConnectionPanel } from "@/components/dashboard/WhatsAppConnectionPanel";

import { validatePixKey } from "@/lib/pix-validation";

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
  head: () => ({ meta: [{ title: "Configuração Inicial — Recebify Pay" }] }),
});

const STEPS = ["Sobre seu negócio", "Sua chave Pix", "Conectar WhatsApp", "Tudo pronto!"];

function OnboardingPage() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [clientsRange, setClientsRange] = useState("");
  const [pixType, setPixType] = useState("");
  const [pixValue, setPixValue] = useState("");
  const [pixError, setPixError] = useState<string | null>(null);

  // WhatsApp connection status (managed by WhatsAppConnectionPanel)
  const [isConnected, setIsConnected] = useState(false);

  // Auth gate + skip if already onboarded
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (profile) {
      if (profile.onboarded) {
        navigate({ to: "/dashboard" });
        return;
      }
      setBusinessName(profile.business_name ?? "");
      setBusinessType(profile.business_type ?? "");
      setClientsRange(profile.clients_range ?? "");
      setPixType(profile.pix_key_type ?? "");
      setPixValue(profile.pix_key_value ?? "");
    } else {
      const t = setTimeout(() => {
        refreshProfile();
      }, 500);
      return () => clearTimeout(t);
    }
  }, [authLoading, user, profile, navigate, refreshProfile]);

  // Confetti on final step
  useEffect(() => {
    if (step !== 3) return;
    let active = true;
    let timerId: any;

    import("canvas-confetti")
      .then((module) => {
        const confettiFn = module.default;
        if (!active) return;

        const fire = () => {
          confettiFn({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
          confettiFn({ particleCount: 40, angle: 60, spread: 55, origin: { x: 0 } });
          confettiFn({ particleCount: 40, angle: 120, spread: 55, origin: { x: 1 } });
        };

        fire();
        timerId = setTimeout(fire, 600);
      })
      .catch((err) => console.error("Failed to load confetti:", err));

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [step]);

  // Elegant loading screen
  if (authLoading || (user && !profile)) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: "var(--bg-color)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div className="flex flex-col items-center gap-3">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "32px", height: "32px", borderRadius: "var(--radius-md)", background: "linear-gradient(135deg, var(--primary-color), var(--primary-hover))", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "white", fontSize: "1.15rem" }}>R</div>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.25rem", letterSpacing: "-0.03em", color: "var(--fg-color)" }}>Recebify <span style={{ color: "var(--primary-hover)" }}>Pay</span></span>
          </div>
          <div style={{ marginTop: "24px", height: "32px", width: "32px", borderRadius: "50%", border: "4px solid var(--primary-color)", borderTopColor: "transparent", animation: "spin 1s linear infinite" }} />
          <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)", marginTop: "12px" }}>Carregando seu perfil...</p>
        </div>
      </div>
    );
  }

  const persist = async (extra: Record<string, unknown> = {}) => {
    if (!user) return false;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        business_name: businessName || null,
        business_type: businessType || null,
        clients_range: clientsRange || null,
        client_count: clientsRange || null,
        pix_key_type: pixType || null,
        pix_key_value: pixValue || null,
        ...extra,
      })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) {
      toast.error("Não foi possível salvar. Tente novamente.");
      return false;
    }
    return true;
  };

  const next = async () => {
    setPixError(null);
    if (step === 0) {
      if (!businessName || !businessType || !clientsRange) return toast.error("Preencha todos os campos.");
      if (!(await persist())) return;
    }
    if (step === 1) {
      if (!pixType || !pixValue) {
        setPixError("Informe o tipo e a chave Pix.");
        return toast.error("Informe o tipo e a chave Pix.");
      }
      const valRes = validatePixKey(pixType, pixValue);
      if (!valRes.valid) {
        setPixError(valRes.message || "Chave Pix inválida.");
        return toast.error(valRes.message || "Chave Pix inválida.");
      }
      if (!(await persist())) return;
    }
    if (step === 2) {
      // Conectar WhatsApp é OPCIONAL — salva o progresso e avança
      if (!(await persist())) return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const finish = async () => {
    if (!(await persist({ onboarded: true, onboarded_at: new Date().toISOString() }))) return;
    await refreshProfile();
    
    try {
      const { trackTrialStarted, trackStartTrial } = await import("@/lib/pixel");
      trackTrialStarted({
        timestamp: Date.now(),
        status: "success",
        plan: "starter"
      });
      trackStartTrial({
        value: 0,
        currency: "BRL",
        content_name: "Starter Trial",
      });
    } catch (err) {
      console.error("Failed to track trial start:", err);
    }

    toast.success("Configuração concluída!");
    navigate({ to: "/dashboard" });
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "var(--bg-color)", position: "relative", paddingBottom: "80px" }}>
      <div className="bg-grid"></div>

      <div className="onboarding-container animate-fade-in">
        {/* Header Logo */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "48px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "var(--radius-md)", background: "linear-gradient(135deg, var(--primary-color), var(--primary-hover))", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "white", fontSize: "0.9rem" }}>R</div>
            <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", letterSpacing: "-0.03em", color: "var(--fg-color)" }}>
              Recebify <span style={{ color: "var(--primary-color)" }}>Pay</span>
            </span>
          </div>
        </div>

        {/* Step Progress Indicators */}
        <div className="step-indicator">
          {STEPS.map((label, idx) => {
            const isCompleted = idx < step;
            const isActive = idx === step;
            return (
              <div
                key={label}
                className={`step-bubble ${isCompleted ? "completed" : ""} ${isActive ? "active" : ""}`}
                title={label}
              >
                {isCompleted ? "✓" : idx + 1}
              </div>
            );
          })}
        </div>

        <div className="onboarding-card">
          {/* Step 1: About your business */}
          {step === 0 && (
            <div className="onboarding-pane active">
              <h3 style={{ fontSize: "1.35rem", marginBottom: "8px" }}>Sobre seu negócio</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)", marginBottom: "24px" }}>
                Conte para nós o básico para personalizar sua experiência.
              </p>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="biz">Nome do negócio</label>
                  <input
                    type="text"
                    id="biz"
                    className="form-input"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Ex: Estúdio Ana Fitness"
                    maxLength={120}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="biz-type">Tipo de negócio</label>
                  <select
                    id="biz-type"
                    className="form-input"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    style={{ backgroundColor: "white" }}
                    required
                  >
                    <option value="">Selecione um tipo</option>
                    <option value="personal_trainer">Personal Trainer</option>
                    <option value="clinica">Clínica</option>
                    <option value="agencia">Agência</option>
                    <option value="autonomo">Autônomo</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="client-qty">Quantos clientes você tem?</label>
                  <select
                    id="client-qty"
                    className="form-input"
                    value={clientsRange}
                    onChange={(e) => setClientsRange(e.target.value)}
                    style={{ backgroundColor: "white" }}
                    required
                  >
                    <option value="">Selecione uma faixa</option>
                    <option value="1-10">1 a 10</option>
                    <option value="11-50">11 a 50</option>
                    <option value="51-200">51 a 200</option>
                    <option value="200+">Mais de 200</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Pix Chave */}
          {step === 1 && (
            <div className="onboarding-pane active">
              <h3 style={{ fontSize: "1.35rem", marginBottom: "8px" }}>Sua chave Pix</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)", marginBottom: "24px" }}>
                Usamos sua chave para gerar os Pix automáticos para seus clientes.
              </p>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="pix-type">Tipo de chave</label>
                  <select
                    id="pix-type"
                    className="form-input"
                    value={pixType}
                    onChange={(e) => { setPixType(e.target.value); setPixError(null); }}
                    style={{ backgroundColor: "white" }}
                    required
                  >
                    <option value="">Selecione</option>
                    <option value="cpf">CPF</option>
                    <option value="cnpj">CNPJ</option>
                    <option value="email">E-mail</option>
                    <option value="telefone">Telefone</option>
                    <option value="aleatoria">Chave aleatória (EVP)</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="pix-val">Chave Pix</label>
                  <input
                    type="text"
                    id="pix-val"
                    className={`form-input ${pixError ? "border-red-500" : ""}`}
                    value={pixValue}
                    onChange={(e) => { setPixValue(e.target.value); setPixError(null); }}
                    placeholder="Sua chave Pix"
                    maxLength={140}
                    required
                  />
                  {pixError && (
                    <span style={{ fontSize: "0.78rem", color: "var(--danger-color, #ef4444)", marginTop: "4px", display: "block", fontWeight: 600 }}>
                      {pixError}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Connect WhatsApp */}
          {step === 2 && (
            <div className="onboarding-pane active">
              <h3 style={{ fontSize: "1.35rem", marginBottom: "8px" }}>Conecte seu WhatsApp (Opcional)</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)", marginBottom: "24px" }}>
                {isConnected
                  ? "Seu WhatsApp foi pareado com sucesso!"
                  : "Conecte seu WhatsApp comercial agora para automação de cobranças, ou conecte mais tarde nas configurações do site."}
              </p>
              
              <div style={{ margin: "24px 0" }}>
                <WhatsAppConnectionPanel
                  profile={profile}
                  onStatusChange={setIsConnected}
                />
              </div>
            </div>
          )}

          {/* Step 4: Summary / Finish */}
          {step === 3 && (
            <div className="onboarding-pane active" style={{ textAlign: "center" }}>
              <div
                style={{
                  margin: "0 auto 24px",
                  display: "grid",
                  height: "80px",
                  width: "80px",
                  placeItems: "center",
                  borderRadius: "50%",
                  backgroundColor: "var(--primary-color)",
                  color: "white",
                  boxShadow: "var(--shadow-lg)"
                }}
              >
                <Check style={{ height: "44px", width: "44px" }} strokeWidth={3} />
              </div>
              <h3 style={{ fontSize: "1.65rem", marginBottom: "8px" }}>Tudo pronto!</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)", marginBottom: "24px" }}>
                Sua conta está configurada. Agora é só começar a cobrar no piloto automático.
              </p>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderRadius: "var(--radius-md)", border: "1px solid var(--panel-border)", backgroundColor: "var(--bg-color)", padding: "16px", textAlign: "left", fontSize: "0.82rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--fg-muted)" }}>Negócio:</span>
                  <strong style={{ color: "var(--fg-color)" }}>{businessName || "—"}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--fg-muted)" }}>Tipo:</span>
                  <strong style={{ color: "var(--fg-color)" }}>{prettyBusiness(businessType)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--fg-muted)" }}>Clientes:</span>
                  <strong style={{ color: "var(--fg-color)" }}>{clientsRange || "—"}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--fg-muted)" }}>Chave Pix:</span>
                  <strong style={{ color: "var(--fg-color)" }}>{pixValue ? `${prettyPix(pixType)} · ${pixValue}` : "—"}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--fg-muted)" }}>WhatsApp:</span>
                  <strong style={{ color: isConnected ? "var(--primary-dark)" : "var(--fg-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    {isConnected ? "✓ Conectado" : "Pendente (Conectar nas Configurações)"}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border/50">
            {step > 0 && step < 3 && (
              <button
                type="button"
                className="btn btn-secondary w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer font-semibold"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={saving}
              >
                <ArrowLeft className="w-4 h-4" /> Voltar
              </button>
            )}
            
            {step === 0 && <span className="hidden sm:inline" />}

            {step < 2 && (
              <button
                type="button"
                onClick={next}
                disabled={saving}
                className="btn btn-primary w-full sm:w-auto sm:ml-auto flex items-center justify-center gap-2 cursor-pointer font-bold shadow-soft"
              >
                {saving ? "Salvando..." : <>Continuar <ArrowRight className="w-4 h-4" /></>}
              </button>
            )}

            {step === 2 && (
              <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto sm:ml-auto">
                {!isConnected && (
                  <button
                    type="button"
                    onClick={next}
                    disabled={saving}
                    className="btn btn-secondary w-full sm:w-auto flex items-center justify-center text-xs font-semibold"
                  >
                    Conectar depois nas Configurações
                  </button>
                )}
                <button
                  type="button"
                  onClick={next}
                  disabled={saving}
                  className="btn btn-primary w-full sm:w-auto flex items-center justify-center gap-2 font-bold shadow-soft text-xs cursor-pointer"
                >
                  {saving ? "Salvando..." : <>{isConnected ? "Continuar" : "Pular por enquanto"} <ArrowRight className="w-4 h-4" /></>}
                </button>
              </div>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={finish}
                disabled={saving}
                className="btn btn-primary w-full flex items-center justify-center gap-2 font-bold text-sm shadow-soft cursor-pointer py-3"
              >
                {saving ? "Finalizando..." : <>Acessar meu dashboard <ArrowRight className="w-4 h-4" /></>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function prettyBusiness(t: string) {
  return ({
    personal_trainer: "Personal Trainer",
    clinica: "Clínica",
    agencia: "Agência",
    autonomo: "Autônomo",
    outro: "Outro",
  } as Record<string, string>)[t] ?? "—";
}
function prettyPix(t: string) {
  return ({ cpf: "CPF", cnpj: "CNPJ", email: "E-mail", telefone: "Telefone", aleatoria: "Aleatória" } as Record<string, string>)[t] ?? "Pix";
}
