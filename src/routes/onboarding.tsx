import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, ArrowRight, CheckCircle2, QrCode, Check, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
  head: () => ({ meta: [{ title: "Configuração inicial — Recebify Pay" }] }),
});

const STEPS = ["Sobre seu negócio", "Sua chave Pix", "Conectar WhatsApp", "Tudo pronto!"];

function OnboardingPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [clientsRange, setClientsRange] = useState("");
  const [pixType, setPixType] = useState("");
  const [pixValue, setPixValue] = useState("");

  // Auth gate + skip if already onboarded
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    supabase
      .from("profiles")
      .select("onboarded, business_name, business_type, clients_range, pix_key_type, pix_key_value")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.onboarded) {
          navigate({ to: "/dashboard" });
          return;
        }
        if (data) {
          setBusinessName(data.business_name ?? "");
          setBusinessType(data.business_type ?? "");
          setClientsRange(data.clients_range ?? "");
          setPixType(data.pix_key_type ?? "");
          setPixValue(data.pix_key_value ?? "");
        }
      });
  }, [authLoading, user, navigate]);

  // Confetti on final step
  useEffect(() => {
    if (step !== 3) return;
    const fire = () => {
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      confetti({ particleCount: 40, angle: 60, spread: 55, origin: { x: 0 } });
      confetti({ particleCount: 40, angle: 120, spread: 55, origin: { x: 1 } });
    };
    fire();
    const t = setTimeout(fire, 600);
    return () => clearTimeout(t);
  }, [step]);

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
      if (!(await persist({ whatsapp_connected: true }))) return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const finish = async () => {
    if (!(await persist({ onboarded: true, onboarded_at: new Date().toISOString() }))) return;
    await refreshProfile();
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
                Escaneie o QR Code abaixo com seu WhatsApp em <strong>Aparelhos conectados → Conectar um aparelho</strong>.
              </p>
              <div className="mt-7 grid place-items-center">
                <div className="rounded-2xl border-2 border-[#25D366] bg-background p-5 shadow-soft">
                  <div className="grid place-items-center rounded-lg bg-white p-4">
                    <QrPlaceholder />
                  </div>
                  <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <QrCode className="h-3.5 w-3.5" /> QR Code expira em 60s
                  </div>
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
            {step > 0 && step < 3 ? (
              <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={saving}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
              </Button>
            ) : <span />}

            {step < 2 && (
              <Button onClick={next} disabled={saving} className="gradient-primary text-primary-foreground shadow-soft">
                {saving ? "Salvando..." : <>Continuar <ArrowRight className="ml-1 h-4 w-4" /></>}
              </Button>
            )}
            {step === 2 && (
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => setStep(3)} disabled={saving}>
                  Pular por agora
                </Button>
                <Button onClick={next} disabled={saving} className="gradient-primary text-primary-foreground shadow-soft">
                  {saving ? "Salvando..." : "Já escaneei, continuar"}
                </Button>
              </div>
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

// Simple decorative QR placeholder (deterministic pattern)
function QrPlaceholder() {
  const size = 21;
  const cells: boolean[] = [];
  for (let i = 0; i < size * size; i++) {
    // pseudo-random pattern based on position
    cells.push(((i * 73 + ((i % size) * 17) + Math.floor(i / size) * 31) % 7) < 3);
  }
  // finder squares (corners)
  const isFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-44 w-44">
      {cells.map((on, i) => {
        const x = i % size, y = Math.floor(i / size);
        if (isFinder(x, y)) return null;
        return on ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0a0a0a" /> : null;
      })}
      {[[0, 0], [size - 7, 0], [0, size - 7]].map(([fx, fy], k) => (
        <g key={k}>
          <rect x={fx} y={fy} width="7" height="7" fill="#0a0a0a" />
          <rect x={fx + 1} y={fy + 1} width="5" height="5" fill="#fff" />
          <rect x={fx + 2} y={fy + 2} width="3" height="3" fill="#0a0a0a" />
        </g>
      ))}
    </svg>
  );
}
