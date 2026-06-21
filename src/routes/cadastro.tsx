import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Mail, Lock, User, Sparkles } from "lucide-react";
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

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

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
        data: { display_name: name.trim(), plan: selectedPlan },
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
          .update({ plan: selectedPlan, display_name: name.trim() || null } as never)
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

        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Nome completo" id="name" icon={User}>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="Seu nome" className="pl-9" />
          </Field>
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
