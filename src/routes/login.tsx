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

  const handleGoogleLogin = async () => {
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

            <div className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleLogin}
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

            <form className="mt-2 space-y-4" onSubmit={submit}>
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
