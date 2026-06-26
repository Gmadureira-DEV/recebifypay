import { Link } from "@tanstack/react-router";
import { Mail, MessageCircle, Instagram, Facebook } from "lucide-react";

export function DashboardFooter() {
  return (
    <footer className="border-t bg-background/40">
      <div className="flex flex-col items-center justify-between gap-4 px-4 py-4 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-xs text-muted-foreground">© 2026 Recebify Pay</p>
        <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
          <Link to="/privacidade" className="hover:text-foreground transition-colors">Privacidade</Link>
          <Link to="/termos" className="hover:text-foreground transition-colors">Termos</Link>
          <div className="flex items-center gap-3 border-l pl-4 border-border">
            <button
              onClick={() => {
                window.location.href = "mailto:" + ["recebifypay.contato", "gmail.com"].join("@");
              }}
              className="hover:text-foreground transition-colors flex items-center gap-1 text-xs text-muted-foreground bg-transparent border-0 p-0 outline-none cursor-pointer"
              title="E-mail de Suporte"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Suporte</span>
            </button>
            <a
              href="https://wa.me/5575988499476"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors flex items-center gap-1 text-emerald-600 dark:text-emerald-500"
              title="Fale no WhatsApp"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href="https://www.instagram.com/recebifypay/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
              title="Instagram"
            >
              <Instagram className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://www.facebook.com/profile.php?id=61590954541615"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
              title="Facebook"
            >
              <Facebook className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

