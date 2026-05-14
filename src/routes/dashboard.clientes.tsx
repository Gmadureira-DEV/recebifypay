import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Phone, Mail, MoreHorizontal } from "lucide-react";

export const Route = createFileRoute("/dashboard/clientes")({
  component: ClientesPage,
});

const clients = [
  { name: "Maria Silva", whats: "(11) 98765-4321", email: "maria@email.com", status: "Ativo", paid: "R$ 1.890", obs: "Cliente VIP" },
  { name: "João Pereira", whats: "(21) 99988-1122", email: "joao@email.com", status: "Ativo", paid: "R$ 980", obs: "Plano mensal" },
  { name: "Ana Costa", whats: "(31) 91234-5678", email: "ana@email.com", status: "Inadimplente", paid: "R$ 320", obs: "Atrasado 3 dias" },
  { name: "Paulo Mendes", whats: "(41) 98877-6655", email: "paulo@email.com", status: "Ativo", paid: "R$ 449", obs: "—" },
  { name: "Lúcia Souza", whats: "(51) 99001-2233", email: "lucia@email.com", status: "Ativo", paid: "R$ 1.620", obs: "Pacote trimestral" },
  { name: "Ricardo Lima", whats: "(61) 98123-4567", email: "ricardo@email.com", status: "Pendente", paid: "R$ 540", obs: "Aguardando Pix" },
];

function ClientesPage() {
  return (
    <>
      <DashboardHeader
        title="Clientes"
        subtitle={`${clients.length} clientes cadastrados`}
        action={
          <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
            <Plus className="mr-1 h-4 w-4" /> Novo cliente
          </Button>
        }
      />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Card className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Buscar por nome, WhatsApp ou e-mail..." className="pl-9" />
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="cursor-pointer">Todos</Badge>
              <Badge variant="secondary" className="cursor-pointer">Ativos</Badge>
              <Badge variant="outline" className="cursor-pointer">Inadimplentes</Badge>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <Card key={c.name} className="group p-5 transition-all hover:shadow-elegant hover:-translate-y-0.5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="gradient-primary text-sm font-bold text-primary-foreground">
                      {c.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <StatusPill status={c.status} />
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                <p className="flex items-center gap-2"><Phone className="h-3 w-3" /> {c.whats}</p>
                <p className="flex items-center gap-2"><Mail className="h-3 w-3" /> {c.email}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t pt-4">
                <div>
                  <p className="text-[10px] text-muted-foreground">Total pago</p>
                  <p className="font-display text-base font-bold">{c.paid}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-muted-foreground">Observações</p>
                  <p className="text-xs">{c.obs}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    Ativo: "bg-primary/15 text-primary",
    Inadimplente: "bg-destructive/15 text-destructive",
    Pendente: "bg-warning/15 text-warning-foreground",
  };
  return <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${map[status]}`}>{status}</span>;
}
