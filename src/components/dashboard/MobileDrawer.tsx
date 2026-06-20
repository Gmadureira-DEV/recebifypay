import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import {
  LayoutDashboard, CreditCard, Receipt, Sparkles, Settings, User, Shield, LogOut, X
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth, type PlanType } from "@/hooks/use-auth";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const planLabels: Record<PlanType, string> = {
  starter: "Teste Grátis",
  pro: "Pro",
  business: "Business",
};

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileDrawer({ isOpen, onClose }: MobileDrawerProps) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);

  const name = profile?.display_name ?? user?.email?.split("@")[0] ?? "Usuário";
  const email = profile?.email ?? user?.email ?? "";
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const plan: PlanType = (profile?.plan as PlanType) ?? "starter";

  // Check admin role securely client-side
  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle()
      .then(({ data }) => {
        if (active && data) {
          setIsAdmin(true);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Disable body scroll when drawer is open
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Handle ESC to close
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleLogout = async () => {
    onClose();
    await signOut();
    toast.success("Você saiu da sua conta.");
    navigate({ to: "/login" });
  };

  const navItems = [
    { to: "/dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
    { to: "/dashboard/cobrancas" as const, label: "Cobranças", icon: CreditCard },
    { to: "/dashboard/financeiro" as const, label: "Recibos", icon: Receipt },
    { to: "/planos" as const, label: "Planos", icon: Sparkles },
    { to: "/dashboard/configuracoes" as const, label: "Configurações", icon: Settings },
    { to: "/dashboard/configuracoes" as const, label: "Perfil", icon: User },
  ];

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Side Drawer */}
      <div
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[280px] flex-col border-r bg-sidebar transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
      >
        {/* Drawer Header */}
        <div className="flex h-16 items-center justify-between border-b px-5">
          <div onClick={onClose} className="cursor-pointer">
            <Logo />
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground transition-colors"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-4">
          {navItems.map((item, index) => {
            const active = path === item.to;
            return (
              <Link
                key={`${item.to}-${index}`}
                to={item.to}
                onClick={onClose}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-soft"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                }`}
              >
                <item.icon className={`h-4 w-4 ${active ? "text-primary" : ""}`} />
                <span className="flex-1">{item.label}</span>
              </Link>
            );
          })}

          {/* Secure Admin Menu Link */}
          {isAdmin && (
            <Link
              to="/admin"
              onClick={onClose}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                path === "/admin"
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "text-red-500/80 hover:bg-red-500/5 hover:text-red-600"
              }`}
            >
              <Shield className={`h-4 w-4 ${path === "/admin" ? "text-red-600 dark:text-red-400" : ""}`} />
              <span className="flex-1">Admin</span>
            </Link>
          )}
        </nav>

        {/* Drawer Footer */}
        <div className="border-t p-4 space-y-3">
          <Link
            to="/planos"
            onClick={onClose}
            className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 transition-colors hover:bg-accent"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">Seu plano</span>
            </div>
            <Badge className="gradient-primary text-primary-foreground border-0 text-[10px]">
              Plano {planLabels[plan]}
            </Badge>
          </Link>

          <div className="flex items-center gap-3 rounded-lg p-2">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="gradient-primary text-primary-foreground text-xs font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            </div>
            <button
              onClick={handleLogout}
              aria-label="Sair"
              className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md hover:bg-sidebar-accent/60"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
