import { Link } from "@tanstack/react-router";

export function DashboardFooter() {
  return (
    <footer className="border-t bg-background/40">
      <div className="flex flex-col items-center justify-between gap-2 px-4 py-4 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-xs text-muted-foreground">© 2026 Recebify Pay</p>
        <div className="flex gap-4 text-xs text-muted-foreground">
          <Link to="/privacidade" className="hover:text-foreground transition-colors">Privacidade</Link>
          <Link to="/termos" className="hover:text-foreground transition-colors">Termos</Link>
          <a href="mailto:contato@recebifypay.com.br" className="hover:text-foreground transition-colors">Suporte</a>
        </div>
      </div>
    </footer>
  );
}
