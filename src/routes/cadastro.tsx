import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { trackCompleteRegistration, hashEmailClient } from "@/lib/pixel";

type Plan = "starter" | "pro" | "business";
const validPlans: Plan[] = ["starter", "pro", "business"];

export const Route = createFileRoute("/cadastro")({
  component: CadastroPage,
  head: () => ({ meta: [{ title: "Cadastrar — Recebify Pay" }] }),
  validateSearch: (search: Record<string, unknown>): { plano?: Plan } => {
    const p = String(search.plano ?? "").toLowerCase() as Plan;
    return validPlans.includes(p) ? { plano: p } : {};
  },
});

function CadastroPage() {
  const navigate = useNavigate();
  const { plano } = useSearch({ from: "/cadastro" });
  const selectedPlan: Plan = plano ?? "starter";

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGoogleSignup = async () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("pending_signup_plan", selectedPlan);
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/onboarding` },
    });
    if (error) toast.error(error.message);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Senha deve ter no mínimo 6 caracteres.");
    if (password !== confirm) return toast.error("As senhas não conferem.");
    setLoading(true);

    const nameToSave = displayName.trim() || email.trim().split("@")[0];

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: { display_name: nameToSave, plan: selectedPlan },
      },
    });

    if (error) {
      setLoading(false);
      return toast.error(error.message);
    }

    if (data.session) {
      if (data.user) {
        await supabase
          .from("profiles")
          .update({ plan: selectedPlan, display_name: nameToSave } as never)
          .eq("user_id", data.user.id);
      }
      const hashedEmail = await hashEmailClient(email);
      trackCompleteRegistration({ email: hashedEmail, plan_name: selectedPlan, timestamp: Date.now(), status: "success" });
      setLoading(false);
      toast.success("Conta criada! Vamos configurar seu negócio.");
      navigate({ to: "/onboarding" });
      return;
    }

    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    const hashedEmail = await hashEmailClient(email);
    trackCompleteRegistration({ email: hashedEmail, plan_name: selectedPlan, timestamp: Date.now(), status: "success" });

    if (signInData.session) {
      setLoading(false);
      toast.success("Conta criada! Vamos configurar seu negócio.");
      navigate({ to: "/onboarding" });
      return;
    }

    setLoading(false);
    const msg = signInError?.message?.toLowerCase() ?? "";
    if (msg.includes("email not confirmed") || msg.includes("not confirmed")) {
      toast.success("Conta criada! Confirme o e-mail que enviamos e depois faça login.", { duration: 8000 });
    } else {
      toast.success("Conta criada! Faça login para continuar.");
    }
    navigate({ to: "/login", search: { email: email.trim() } });
  };

  return (
    <div className="split-layout">
      {/* Form Panel */}
      <div className="auth-column">
        <div className="bg-grid" />
        <div style={{ position: "relative", zIndex: 10, maxWidth: 400, width: "100%", margin: "0 auto" }}>
          {/* Logo */}
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 40 }}>
            <div className="logo-mark-lg">R</div>
            <span className="logo-text-lg">Recebify <span className="logo-accent">Pay</span></span>
          </Link>

          <h2 style={{ fontSize: "1.85rem", fontWeight: 700, marginBottom: 8 }}>Crie sua conta grátis</h2>
          <p style={{ color: "var(--fg-muted)", fontSize: "0.9rem", marginBottom: 32 }}>
            Experimente grátis por 14 dias. Sem necessidade de cartão de crédito.
          </p>

          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Seu nome completo</label>
              <input
                type="text"
                id="reg-name"
                required
                placeholder="Ex: Ana Silva"
                className="form-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">E-mail corporativo</label>
              <input
                type="email"
                id="reg-email"
                required
                placeholder="voce@email.com"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-pass">Senha de acesso</label>
              <input
                type="password"
                id="reg-pass"
                required
                minLength={6}
                placeholder="Mínimo 6 caracteres"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">Confirmar senha</label>
              <input
                type="password"
                id="reg-confirm"
                required
                minLength={6}
                placeholder="Repita a senha"
                className="form-input"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: "100%", fontWeight: 700, marginTop: 8 }}
            >
              {loading ? "Criando..." : "Iniciar teste grátis"}
            </button>
          </form>

          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0" }}>
            <div style={{ flex: 1, height: 1, background: "var(--panel-border)" }} />
            <span style={{ fontSize: "0.75rem", color: "var(--fg-light)" }}>ou</span>
            <div style={{ flex: 1, height: 1, background: "var(--panel-border)" }} />
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: "100%", gap: 10 }}
            onClick={handleGoogleSignup}
          >
            <svg width="18" height="18" viewBox="0 0 18 18">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84c-.21 1.13-.84 2.09-1.8 2.73v2.27h2.91c1.7-1.57 2.69-3.88 2.69-6.64z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.91-2.27c-.81.54-1.85.86-3.05.86-2.35 0-4.34-1.58-5.05-3.71H.95v2.34C2.43 15.98 5.48 18 9 18z"/>
              <path fill="#FBBC05" d="M3.95 10.7c-.18-.54-.28-1.11-.28-1.7s.1-1.16.28-1.7V4.96H.95A8.996 8.996 0 000 9c0 1.45.35 2.83.95 4.04l3-2.34z"/>
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0 5.48 0 2.43 2.02.95 4.96l3 2.34C4.66 5.16 6.65 3.58 9 3.58z"/>
            </svg>
            Continuar com Google
          </button>

          <div style={{ marginTop: 32, textAlign: "center" }}>
            <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>
              Já possui conta?{" "}
              <Link to="/login" style={{ color: "var(--primary-hover)", fontWeight: 700 }}>
                Acessar minha conta
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Visual Panel */}
      <div className="visual-column">
        <div style={{ position: "absolute", top: "-10%", right: "-10%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(16,185,129,0.12) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "relative", zIndex: 10, maxWidth: 440 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--primary-color)", textTransform: "uppercase", display: "block", marginBottom: 12, letterSpacing: "0.1em" }}>
            Painel de Recebimentos
          </span>
          <h2 style={{ color: "white", fontSize: "2.25rem", marginBottom: 24, lineHeight: 1.25 }}>
            Reduza inadimplência e receba no Pix instantaneamente.
          </h2>
          <p style={{ color: "#94a3b8", fontSize: "0.98rem", fontWeight: 300, lineHeight: 1.6, marginBottom: 40 }}>
            Conecte seu WhatsApp comercial e configure disparos automáticos Pix de forma prática e com confirmações integradas.
          </p>
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "var(--radius-xl)", padding: 24, backdropFilter: "blur(8px)" }}>
            <strong style={{ fontSize: "0.82rem", color: "white", display: "block", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              ATIVIDADE EM TEMPO REAL
            </strong>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 10 }}>
                <div>
                  <strong style={{ color: "white", display: "block" }}>João da Silva</strong>
                  <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Assinatura Consultoria</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong style={{ color: "var(--primary-color)", display: "block" }}>R$ 350,00</strong>
                  <span style={{ fontSize: "0.65rem", color: "#34d399", fontWeight: 700 }}>Confirmado</span>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem" }}>
                <div>
                  <strong style={{ color: "white", display: "block" }}>Maria Oliveira</strong>
                  <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Mensalidade Desenvolvimento</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong style={{ color: "var(--primary-color)", display: "block" }}>R$ 290,00</strong>
                  <span style={{ fontSize: "0.65rem", color: "#34d399", fontWeight: 700 }}>Confirmado</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
