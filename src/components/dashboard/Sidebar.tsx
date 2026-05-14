import { Link, useRouterState } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import {
  LayoutDashboard,
  Users,
  Receipt,
  QrCode,
  Workflow,
  MessageCircle,
  LineChart,
  Settings,
  Sparkles,
  LogOut,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const items = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/dashboard/clientes", label: "Clientes", icon: Users },
  { to: "/dashboard/cobrancas", label: "Cobranças", icon: Receipt },
  { to: "/dashboard/pix", label: "Pix", icon: QrCode },
  { to: "/dashboard/automacoes", label: "Automações", icon: Workflow },
  { to: "/dashboard/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { to: "/dashboard/financeiro", label: "Financeiro", icon: LineChart },
  { to: "/dashboard/ia", label: "IA de cobrança", icon: Sparkles, badge: "novo" },
  { to: "/dashboard/configuracoes", label: "Configurações", icon: Settings },
];

export function DashboardSidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-sidebar lg:flex">
      <div className="flex h-16 items-center border-b px-5">
        <Logo />
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {items.map((item) => {
          const active = path === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-soft"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              }`}
            >
              <item.icon className={`h-4 w-4 ${active ? "text-primary" : ""}`} />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <Badge variant="secondary" className="h-5 px-1.5 text-[10px] gradient-primary text-primary-foreground border-0">
                  {item.badge}
                </Badge>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-3">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="gradient-primary text-primary-foreground text-xs font-bold">CM</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-semibold">Carlos Mendes</p>
            <p className="truncate text-xs text-muted-foreground">carlos@studio.com</p>
          </div>
          <Link to="/" className="text-muted-foreground hover:text-foreground">
            <LogOut className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
