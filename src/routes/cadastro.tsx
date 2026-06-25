import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Mail, Lock, Sparkles } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { trackCompleteRegistration, hashEmailClient } from "@/lib/pixel";

type Plan = "starter" | "pro" | "business";
const validPlans: Plan[] = ["starter", "pro", "business"];

export const Route = createFileRoute("/cadastro")({
  component: CadastroPage,
  head: () => ({ meta: [{ title: "Criar conta — Recebify Pay" }] }),
  validateSearch: (search: Record<string, unknown>): { plano?: Plan } => {
    const p = String(search.plano ?? "").toLowerCase() as Plan;
    return validPlans.includes(p) ? { plano: p } : {};
  },
});

const planLabels: Record<Plan, string> = {
  starter: "Starter",
  pro: "Pro",
  business: "Business",
};

function CadastroPage() {
  const navigate = useNavigate();
  const { plano } = useSearch({ from: "/cadastro" });
  const selectedPlan: Plan = plano ?? "starter";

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
      options: {
        redirectTo: `${window.location.origin}/onboarding`,
      },
    });
    if (error) {
      toast.error(error.message);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Senha deve ter no mínimo 6 caracteres.");
    if (password !== confirm) return toast.error("As senhas não conferem.");
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: { display_name: email.trim(), plan: selectedPlan },
      },
    });

    if (error) {
      setLoading(false);
      return toast.error(error.message);
    }

    // Sessão ativa = pode entrar imediatamente (confirmação de e-mail desligada no Supabase)
    if (data.session) {
      if (data.user) {
        await supabase
          .from("profiles")
          .update({ plan: selectedPlan, display_name: email.trim() || null } as never)
          .eq("user_id", data.user.id);
      }
      
      const hashedEmail = await hashEmailClient(email);
      trackCompleteRegistration({
        email: hashedEmail,
        plan_name: selectedPlan,
        timestamp: Date.now(),
        status: "success",
      });

      setLoading(false);
      toast.success("Conta criada! Vamos configurar seu negócio.");
      navigate({ to: "/onboarding" });
      return;
    }

    // Sem sessão: tentar login (mesmo projeto com confirmação opcional)
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    const hashedEmail = await hashEmailClient(email);
    trackCompleteRegistration({
      email: hashedEmail,
      plan_name: selectedPlan,
      timestamp: Date.now(),
      status: "success",
    });

    if (signInData.session) {
      setLoading(false);
      toast.success("Conta criada! Vamos configurar seu negócio.");
      navigate({ to: "/onboarding" });
      return;
    }

    setLoading(false);

    const msg = signInError?.message?.toLowerCase() ?? "";
    if (msg.includes("email not confirmed") || msg.includes("not confirmed")) {
      toast.success("Conta criada! Confirme o e-mail que enviamos e depois faça login.", {
        duration: 8000,
      });
    } else if (msg.includes("invalid login")) {
      toast.success("Conta criada! Confirme seu e-mail (se solicitado) e faça login.", {
        duration: 8000,
      });
    } else {
      toast.success("Conta criada! Faça login para continuar.");
    }

    navigate({ to: "/login", search: { email: email.trim() } });
  };

  return (
    <div className="grid min-h-screen place-items-center bg-secondary/30 p-6">
      <div className="w-full max-w-sm animate-fade-up">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-center">Crie sua conta</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">Comece a automatizar suas cobranças em minutos.</p>

        <div className="mt-5 flex justify-center">
          <Badge variant="secondary" className="gap-1.5 rounded-full px-3 py-1">
            <Sparkles className="h-3 w-3 text-primary" />
            Plano selecionado: <span className="font-semibold">{planLabels[selectedPlan]}</span>
          </Badge>
        </div>

        <div className="mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={handleGoogleSignup}
            className="w-full bg-white border border-border text-zinc-700 hover:bg-zinc-50 flex items-center justify-center gap-2 py-6 font-semibold shadow-sm"
          >
            <svg className="h-5 w-5 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
            </svg>
            Continuar com Google
          </Button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#fbfcfa] dark:bg-[#202525] px-2 text-muted-foreground">ou</span>
            </div>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="E-mail" id="email" icon={Mail}>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="voce@email.com" className="pl-9" />
          </Field>
          <Field label="Senha" id="password" icon={Lock}>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="Mínimo 6 caracteres" className="pl-9" />
          </Field>
          <Field label="Confirmar senha" id="confirm" icon={Lock}>
            <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} placeholder="Repita a senha" className="pl-9" />
          </Field>

          <Button type="submit" disabled={loading} className="w-full gradient-primary text-primary-foreground shadow-soft">
            {loading ? "Criando..." : <>Criar conta grátis <ArrowRight className="ml-1 h-4 w-4" /></>}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Já tem conta? <Link to="/login" className="font-medium text-primary hover:underline">Entrar</Link>
        </p>
      </div>
    </div>
  );
}

function Field({ label, id, icon: Icon, children }: {
  label: string;
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        {children}
      </div>
    </div>
  );
}
