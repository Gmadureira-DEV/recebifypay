import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, ArrowRight, CheckCircle2, QrCode, Check, MessageCircle, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { getWhatsAppStatusFn } from "@/lib/whatsapp";

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
  head: () => ({ meta: [{ title: "Configuração inicial — Recebify Pay" }] }),
});

const STEPS = ["Sobre seu negócio", "Sua chave Pix", "Conectar WhatsApp", "Tudo pronto!"];

function OnboardingPage() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const isMobile = useIsMobile();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [clientsRange, setClientsRange] = useState("");
  const [pixType, setPixType] = useState("");
  const [pixValue, setPixValue] = useState("");

  // Real WhatsApp connection state
  const getWhatsAppStatus = useServerFn(getWhatsAppStatusFn);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Auth gate + skip if already onboarded (using centralized auth context)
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
      // Fetch fallback: refresh if profile is null (e.g. trigger lag)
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

    import("canvas-confetti").then((module) => {
      const confettiFn = module.default;
      if (!active) return;

      const fire = () => {
        confettiFn({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        confettiFn({ particleCount: 40, angle: 60, spread: 55, origin: { x: 0 } });
        confettiFn({ particleCount: 40, angle: 120, spread: 55, origin: { x: 1 } });
      };

      fire();
      timerId = setTimeout(fire, 600);
    }).catch((err) => console.error("Failed to load confetti:", err));

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [step]);

  // Poll WhatsApp Connection Status when on step 2
  useEffect(() => {
    if (step !== 2 || !user) return;

    let active = true;
    setQrLoading(true);

    const checkStatus = async () => {
      try {
        const res = await getWhatsAppStatus();
        if (!active) return;
        setQrLoading(false);

        if (res.error) {
          setQrError(res.error);
          return;
        }

        if (res.status === "connected") {
          setIsConnected(true);
          setQrCodeUrl(null);
          setQrError(null);
        } else {
          setIsConnected(false);
          if (res.qrcode) {
            setQrCodeUrl(res.qrcode);
          }
          setQrError(null);
        }
      } catch (err: any) {
        if (!active) return;
        setQrLoading(false);
        setQrError(err.message || "Erro de rede ao carregar QR Code.");
      }
    };

    checkStatus();

    // Poll every 3 seconds
    const interval = setInterval(() => checkStatus(), 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [step, user]);

  useEffect(() => {
    if (isConnected) {
      import("@/lib/pixel").then(({ trackWhatsAppConnected, trackContact }) => {
        trackWhatsAppConnected({ timestamp: Date.now() });
        trackContact({ content_name: "WhatsApp Connected" });
      }).catch((err) => console.error("Failed to track WhatsApp connection:", err));
    }
  }, [isConnected]);

  // Elegant loading screen while authentication/profile is resolving
  // Placed after all hook declarations to satisfy the React Rules of Hooks
  if (authLoading || (user && !profile)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-secondary/30">
        <div className="flex flex-col items-center gap-3">
          <Logo />
          <div className="mt-6 h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground animate-pulse">Carregando seu perfil...</p>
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
    if (step === 0) {
      if (!businessName || !businessType || !clientsRange) return toast.error("Preencha todos os campos.");
      if (!(await persist())) return;
    }
    if (step === 1) {
      if (!pixType || !pixValue) return toast.error("Informe sua chave Pix.");
      if (!(await persist())) return;
    }
    if (step === 2) {
      if (!isConnected) return toast.error("Aguardando a conexão real com o WhatsApp.");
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

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Top bar with progress */}
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo />
          <p className="text-xs text-muted-foreground">Etapa {step + 1} de {STEPS.length}</p>
        </div>
        <div className="h-1 w-full bg-muted">
          <div
            className="h-full gradient-primary transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-7 flex items-center gap-2 text-xs">
          {STEPS.map((label, i) => (
            <div key={label} className={`flex items-center gap-2 ${i === step ? "text-foreground font-semibold" : i < step ? "text-primary" : "text-muted-foreground"}`}>
              <span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold ${
                i < step ? "bg-primary text-primary-foreground" :
                i === step ? "border-2 border-primary text-primary" :
                "border border-border text-muted-foreground"
              }`}>
                {i < step ? "✓" : i + 1}
              </span>
              <span className="hidden sm:inline">{label}</span>
              {i < STEPS.length - 1 && <span className="mx-1 hidden h-px w-6 bg-border sm:block" />}
            </div>
          ))}
        </div>

        <Card className="p-6 sm:p-9 shadow-elegant animate-fade-up">
          {step === 0 && (
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">Sobre seu negócio</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Conta pra gente o básico para personalizar sua experiência.</p>
              <div className="mt-7 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="biz">Nome do negócio</Label>
                  <Input id="biz" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Ex: Estúdio Ana Fitness" maxLength={120} />
                </div>
                <div className="space-y-1.5">
                  <Label>Tipo de negócio</Label>
                  <Select value={businessType} onValueChange={setBusinessType}>
                    <SelectTrigger><SelectValue placeholder="Selecione um tipo" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal_trainer">Personal Trainer</SelectItem>
                      <SelectItem value="clinica">Clínica</SelectItem>
                      <SelectItem value="agencia">Agência</SelectItem>
                      <SelectItem value="autonomo">Autônomo</SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Quantos clientes você tem?</Label>
                  <Select value={clientsRange} onValueChange={setClientsRange}>
                    <SelectTrigger><SelectValue placeholder="Selecione uma faixa" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1-10">1 a 10</SelectItem>
                      <SelectItem value="11-50">11 a 50</SelectItem>
                      <SelectItem value="51-200">51 a 200</SelectItem>
                      <SelectItem value="200+">Mais de 200</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">Sua chave Pix</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Usamos sua chave para gerar os Pix automáticos para seus clientes.
              </p>
              <div className="mt-7 space-y-4">
                <div className="space-y-1.5">
                  <Label>Tipo de chave</Label>
                  <Select value={pixType} onValueChange={setPixType}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cpf">CPF</SelectItem>
                      <SelectItem value="cnpj">CNPJ</SelectItem>
                      <SelectItem value="email">E-mail</SelectItem>
                      <SelectItem value="telefone">Telefone</SelectItem>
                      <SelectItem value="aleatoria">Chave aleatória</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pix">Valor da chave</Label>
                  <Input id="pix" value={pixValue} onChange={(e) => setPixValue(e.target.value)} placeholder="Sua chave Pix" maxLength={140} />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#25D366]/10 text-[#25D366]">
                <MessageCircle className="h-9 w-9" strokeWidth={2.2} />
              </div>
              <h1 className="mt-5 text-center font-display text-2xl font-bold tracking-tight">Conectar WhatsApp</h1>
              <p className="mt-1.5 text-center text-sm text-muted-foreground">
                {isConnected 
                  ? "Seu WhatsApp foi pareado com sucesso!" 
                  : "Escaneie o QR Code abaixo com seu WhatsApp em Aparelhos conectados → Conectar um aparelho."}
              </p>

              {!isConnected && isMobile && (
                <div className="mt-4 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-400 text-xs leading-relaxed animate-fade-up">
                  <div className="flex gap-2.5 items-start">
                    <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Está usando o celular?</p>
                      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                        Como você está no celular, você pode tirar um print deste QR Code e enviá-lo para outro dispositivo (como computador ou tablet) para escanear, ou preferencialmente acessar esta página de onboarding diretamente de um computador para realizar o pareamento com facilidade.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-7 grid place-items-center">
                <div className="rounded-2xl border-2 border-[#25D366] bg-background p-5 shadow-soft">
                  <div className="grid h-48 w-48 place-items-center rounded-lg bg-white p-4">
                    {isConnected ? (
                      <div className="text-center animate-scale-in">
                        <Check className="mx-auto h-16 w-16 text-emerald-500" strokeWidth={3} />
                        <span className="mt-2 block text-xs font-semibold text-emerald-600">Conectado!</span>
                      </div>
                    ) : qrLoading && !qrCodeUrl ? (
                      <div className="text-center text-xs text-muted-foreground animate-pulse">
                        Inicializando instância...
                      </div>
                    ) : qrError ? (
                      <div className="text-center text-xs text-destructive p-2 font-medium">
                        {qrError}
                      </div>
                    ) : qrCodeUrl ? (
                      <img src={qrCodeUrl} className="h-44 w-44 object-contain animate-fade-in" alt="WhatsApp QR Code" />
                    ) : (
                      <div className="text-center text-xs text-muted-foreground animate-pulse">
                        Gerando QR Code...
                      </div>
                    )}
                  </div>
                  {!isConnected && (
                    <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                      <QrCode className="h-3.5 w-3.5 animate-pulse" /> Status atualizado em tempo real
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="text-center">
              <div className="mx-auto grid h-20 w-20 animate-scale-in place-items-center rounded-full bg-emerald-500 text-white shadow-elegant">
                <Check className="h-11 w-11" strokeWidth={3} />
              </div>
              <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">Tudo pronto!</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Sua conta está configurada. Agora é só começar a cobrar no piloto automático.
              </p>
              <div className="mt-7 space-y-2 rounded-xl border bg-secondary/40 p-4 text-left text-sm">
                <Summary label="Negócio" value={businessName || "—"} />
                <Summary label="Tipo" value={prettyBusiness(businessType)} />
                <Summary label="Base de clientes" value={clientsRange || "—"} />
                <Summary label="Chave Pix" value={pixValue ? `${prettyPix(pixType)} · ${pixValue}` : "—"} />
                <Summary label="WhatsApp" value="Conectado" success />
              </div>
            </div>
          )}

          {/* Nav */}
          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 0 && step < 3 && (
              <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={saving}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
              </Button>
            )}
            
            {step === 0 && <span />}

            {step < 2 && (
              <Button onClick={next} disabled={saving} className="ml-auto gradient-primary text-primary-foreground shadow-soft">
                {saving ? "Salvando..." : <>Continuar <ArrowRight className="ml-1 h-4 w-4" /></>}
              </Button>
            )}

            {step === 2 && (
              <Button 
                onClick={next} 
                disabled={saving || !isConnected} 
                className="ml-auto gradient-primary text-primary-foreground shadow-soft"
              >
                {saving ? "Salvando..." : <>Continuar <ArrowRight className="ml-1 h-4 w-4" /></>}
              </Button>
            )}

            {step === 3 && (
              <Button onClick={finish} disabled={saving} className="ml-auto gradient-primary text-primary-foreground shadow-elegant">
                {saving ? "Finalizando..." : <>Acessar meu dashboard <ArrowRight className="ml-1 h-4 w-4" /></>}
              </Button>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}

function Summary({ label, value, success }: { label: string; value: string; success?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium ${success ? "inline-flex items-center gap-1 text-primary" : ""}`}>
        {success && <CheckCircle2 className="h-3.5 w-3.5" />} {value}
      </span>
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
