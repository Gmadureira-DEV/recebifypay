import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowRight, Mail, Lock } from "lucide-react";

export const Route = createFileRoute("/login")({
  component: LoginPage,
  head: () => ({ meta: [{ title: "Entrar — Recebify Pay" }] }),
});

function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left */}
      <div className="flex flex-col p-6 sm:p-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm animate-fade-up">
            <h1 className="font-display text-3xl font-bold tracking-tight">Bem-vindo de volta</h1>
            <p className="mt-2 text-sm text-muted-foreground">Entre para gerenciar suas cobranças automáticas.</p>

            <Button variant="outline" className="mt-8 w-full gap-2 shadow-soft">
              <GoogleIcon /> Continuar com Google
            </Button>

            <div className="my-6 flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">ou com e-mail</span>
              <Separator className="flex-1" />
            </div>

            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="voce@email.com" className="pl-9" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha</Label>
                  <a href="#" className="text-xs text-primary hover:underline">Esqueci a senha</a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type="password" placeholder="••••••••" className="pl-9" />
                </div>
              </div>
              <Button asChild className="w-full gradient-primary text-primary-foreground shadow-soft">
                <Link to="/dashboard">Entrar <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Não tem conta?{" "}
              <Link to="/dashboard" className="font-medium text-primary hover:underline">Criar grátis</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="relative hidden overflow-hidden bg-secondary/40 lg:block">
        <div className="absolute inset-0 grid-pattern opacity-50" />
        <div className="absolute -right-32 top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-primary/30 blur-[120px]" />
        <div className="relative flex h-full items-center justify-center p-10">
          <Card className="w-full max-w-md p-7 shadow-elegant glass">
            <p className="text-xs font-medium text-muted-foreground">Faturamento de hoje</p>
            <p className="mt-1 font-display text-4xl font-bold gradient-text">R$ 4.287,90</p>
            <p className="mt-1 text-xs text-primary">↑ 24% vs ontem</p>
            <div className="mt-5 flex h-32 items-end gap-1.5">
              {[30, 45, 38, 60, 52, 75, 68, 82, 70, 90, 85, 95].map((h, i) => (
                <div key={i} className="flex-1 rounded-t gradient-primary opacity-90" style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="mt-5 space-y-2.5">
              {[
                { n: "Maria Silva", v: "R$ 149,90", t: "agora" },
                { n: "João Pereira", v: "R$ 89,00", t: "2min atrás" },
                { n: "Ana Costa", v: "R$ 320,00", t: "12min atrás" },
              ].map((p) => (
                <div key={p.n} className="flex items-center justify-between rounded-lg bg-background/60 p-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-7 w-7 place-items-center rounded-full gradient-primary text-[10px] font-bold text-primary-foreground">{p.n[0]}</div>
                    <div>
                      <p className="text-xs font-medium">{p.n}</p>
                      <p className="text-[10px] text-muted-foreground">{p.t}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-primary">+{p.v}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
