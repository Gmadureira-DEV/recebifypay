import { Bell, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { MobileDrawer } from "@/components/dashboard/MobileDrawer";

export function DashboardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  const { user, profile } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const name = profile?.display_name ?? user?.email?.split("@")[0] ?? "U";
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
        <div className="flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="lg:hidden text-muted-foreground hover:text-foreground text-2xl transition-colors p-1.5 focus:outline-none"
            aria-label="Abrir menu"
          >
            ☰
          </button>
          <div className="flex-1">
            <h1 className="font-display text-lg font-bold tracking-tight sm:text-xl">{title}</h1>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="hidden md:block relative w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar clientes, cobranças..." className="pl-9 h-9 bg-muted/50" />
          </div>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
          </Button>
          <Avatar className="h-8 w-8 lg:hidden">
            <AvatarFallback className="gradient-primary text-primary-foreground text-xs font-bold">{initials}</AvatarFallback>
          </Avatar>
          {action}
        </div>
      </header>

      <MobileDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
    </>
  );
}
