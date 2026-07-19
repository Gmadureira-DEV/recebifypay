import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/esqueci-senha")({
  component: ForgotPage,
  head: () => ({ meta: [{ title: "Recuperar Senha — Recebify Pay" }] }),
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setSent(true);
    toast.success("E-mail de recuperação enviado!");
  };

  // Shared visual column (same as login/cadastro)
  const VisualColumn = (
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
  );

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

          <h2 style={{ fontSize: "1.85rem", fontWeight: 700, marginBottom: 8 }}>Recuperar senha</h2>
          <p style={{ color: "var(--fg-muted)", fontSize: "0.9rem", marginBottom: 32 }}>
            {sent
              ? "Verifique sua caixa de entrada para redefinir a senha."
              : "Insira o seu e-mail corporativo para receber as instruções de recuperação."}
          </p>

          {!sent && (
            <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reset-email">E-mail corporativo</label>
                <input
                  type="email"
                  id="reset-email"
                  required
                  placeholder="voce@email.com"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: "100%", fontWeight: 700, marginTop: 8 }}
              >
                {loading ? "Enviando..." : "Enviar instruções"}
              </button>
            </form>
          )}

          {sent && (
            <div style={{ background: "var(--success-bg)", border: "1px solid rgba(16,185,129,0.2)", borderRadius: "var(--radius-md)", padding: "16px 20px", fontSize: "0.88rem", color: "var(--success-color)", fontWeight: 500 }}>
              ✓ Verifique seu e-mail e siga as instruções para redefinir sua senha.
            </div>
          )}

          <div style={{ marginTop: 32, textAlign: "center" }}>
            <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>
              Lembrou a senha?{" "}
              <Link to="/login" style={{ color: "var(--primary-hover)", fontWeight: 700 }}>
                Acessar login
              </Link>
            </p>
          </div>
        </div>
      </div>

      {VisualColumn}
    </div>
  );
}
