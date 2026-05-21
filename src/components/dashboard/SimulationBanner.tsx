import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Eye, X } from "lucide-react";

export function SimulationBanner() {
  const [userName, setUserName] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const sync = () => {
      const name = localStorage.getItem("admin_view_user_name");
      setUserName(name);
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  if (!userName) return null;

  const exit = () => {
    localStorage.removeItem("admin_view_user_id");
    localStorage.removeItem("admin_view_user_name");
    setUserName(null);
    navigate({ to: "/admin" });
  };

  return (
    <div className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-orange-500 px-4 py-2 text-sm text-white shadow">
      <div className="flex items-center gap-2">
        <Eye className="h-4 w-4" />
        <span>⚠️ Visualizando como <strong>{userName}</strong> — Você é o administrador</span>
      </div>
      <Button size="sm" variant="ghost" onClick={exit} className="h-7 text-white hover:bg-orange-600">
        <X className="h-3.5 w-3.5 mr-1" /> Sair da simulação
      </Button>
    </div>
  );
}
