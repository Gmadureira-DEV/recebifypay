import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { ArrowRight, Mail, Lock } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { trackLogin } from "@/lib/pixel";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({ meta: [{ title: "Entrar — Recebify Pay" }] }),
  validateSearch: (search: Record<string, unknown>): { email?: string } => {
    const email = typeof search.email === "string" ? search.email : undefined;
    return email ? { email } : {};
  },
});

function LoginPage() {
  const navigate = useNavigate();
  const { email: emailFromSearch } = useSearch({ from: "/login" });
  const [email, setEmail] = useState(emailFromSearch ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("email not confirmed") || msg.includes("not confirmed")) {
        return toast.error("Confirme seu e-mail antes de entrar. Verifique a caixa de entrada e spam.");
      }
      return toast.error(error.message);
    }
    trackLogin({
      status: "success",
      content_name: "Login de Usuário",
    });
    toast.success("Bem-vindo de volta!");
    // Verifica se já completou o onboarding
    let onboarded = true;
    if (data.user) {
      const { data: prof } = await supabase
        .from("profiles").select("onboarded").eq("user_id", data.user.id).maybeSingle();
      onboarded = !!prof?.onboarded;
    }
    navigate({ to: onboarded ? "/dashboard" : "/onboarding" });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm animate-fade-up">
            <h1 className="font-display text-3xl font-bold tracking-tight">Bem-vindo de volta</h1>
            <p className="mt-2 text-sm text-muted-foreground">Entre para gerenciar suas cobranças automáticas.</p>

            <form className="mt-8 space-y-4" onSubmit={submit}>
              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" className="pl-9" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha</Label>
                  <Link to="/esqueci-senha" className="text-xs text-primary hover:underline">Esqueci a senha</Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-9" />
                </div>
              </div>
              <Button type="submit" disabled={loading} className="w-full gradient-primary text-primary-foreground shadow-soft">
                {loading ? "Entrando..." : <>Entrar <ArrowRight className="ml-1 h-4 w-4" /></>}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Não tem conta?{" "}
              <Link to="/cadastro" className="font-medium text-primary hover:underline">Criar grátis</Link>
            </p>
          </div>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-secondary/40 lg:block">
        <div className="absolute inset-0 grid-pattern opacity-50" />
        <div className="absolute -right-32 top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-primary/30 blur-[120px]" />
        <div className="relative flex h-full items-center justify-center p-10">
          <Card className="w-full max-w-md p-7 shadow-elegant glass">
            <p className="text-xs font-medium text-muted-foreground">Seu painel em tempo real</p>
            <p className="mt-1 font-display text-4xl font-bold gradient-text">R$ 0,00</p>
            <p className="mt-1 text-xs text-muted-foreground">Comece vazio e cresça com dados reais</p>
            <div className="mt-5 flex h-32 items-end gap-1.5">
              {[8, 12, 10, 14, 11, 16, 13, 18, 15, 20, 17, 22].map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-primary/20" style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="mt-5 rounded-lg bg-background/60 p-4 text-center text-sm text-muted-foreground">
              Cobranças, clientes e Pix aparecem aqui conforme você cadastra no sistema.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
