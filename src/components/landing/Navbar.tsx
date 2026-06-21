import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { trackLead, trackCustom } from "@/lib/pixel";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="glass border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              onClick={() => trackCustom("ViewContent", { content_name: "Funcionalidades", content_category: "Recursos" })}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Recursos
            </a>
            <a href="#demo" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Demonstração</a>
            <a
              href="#pricing"
              onClick={() => trackCustom("ViewContent", { content_name: "Página de Preços", content_category: "Preços" })}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Planos
            </a>
            <a href="#faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/login">Entrar</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="gradient-primary text-primary-foreground shadow-soft hover:opacity-90"
              onClick={() => trackLead({ content_name: "Nav CTA Teste Grátis" })}
            >
              <Link to="/cadastro">Teste grátis</Link>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

