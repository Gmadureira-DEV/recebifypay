import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/dashboard/clientes")({
  component: ClientesPage,
});

type Client = {
  id: string;
  name: string;
  phone: string;
  email: string;
  plan: string;
  status: "active" | "overdue";
  nextDue: string;
};

const MOCK: Client[] = [
  { id: "1", name: "Maria Silva", phone: "(11) 98765-4321", email: "maria@email.com", plan: "Mensalidade Premium", status: "active", nextDue: "2026-06-05" },
  { id: "2", name: "João Pereira", phone: "(21) 99876-5432", email: "joao@email.com", plan: "Plano Básico", status: "overdue", nextDue: "2026-05-10" },
  { id: "3", name: "Ana Costa", phone: "(31) 98123-4567", email: "ana@email.com", plan: "Personal Trainer", status: "active", nextDue: "2026-06-15" },
  { id: "4", name: "Carlos Mendes", phone: "(41) 99234-5678", email: "carlos@email.com", plan: "Mensalidade Premium", status: "active", nextDue: "2026-06-20" },
  { id: "5", name: "Beatriz Souza", phone: "(51) 98345-6789", email: "bea@email.com", plan: "Plano Básico", status: "overdue", nextDue: "2026-05-08" },
  { id: "6", name: "Rafael Lima", phone: "(61) 99456-7890", email: "rafael@email.com", plan: "Consultoria Mensal", status: "active", nextDue: "2026-06-12" },
];

function ClientesPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "overdue">("all");
  const [open, setOpen] = useState(false);

  const list = useMemo(() => {
    return MOCK.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      if (search.trim() && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [search, filter]);

  return (
    <>
      <DashboardHeader
        title="Clientes"
        subtitle={`${list.length} ${list.length === 1 ? "cliente" : "clientes"}`}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
                <Plus className="mr-1 h-4 w-4" /> Novo cliente
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo cliente</DialogTitle></DialogHeader>
              <p className="text-sm text-muted-foreground">Formulário em construção.</p>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Fechar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Card className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome..."
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              {([
                ["all", "Todos"], ["active", "Ativos"], ["overdue", "Inadimplentes"],
              ] as const).map(([k, l]) => (
                <Badge
                  key={k}
                  variant={filter === k ? "default" : "outline"}
                  className={`cursor-pointer ${filter === k ? "gradient-primary text-primary-foreground border-0" : ""}`}
                  onClick={() => setFilter(k)}
                >{l}</Badge>
              ))}
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Próximo vencimento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                      Nenhum cliente encontrado.
                    </TableCell>
                  </TableRow>
                ) : list.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.phone}</TableCell>
                    <TableCell className="text-muted-foreground">{c.email}</TableCell>
                    <TableCell>{c.plan}</TableCell>
                    <TableCell>
                      {c.status === "active" ? (
                        <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0">Ativo</Badge>
                      ) : (
                        <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/15 border-0">Inadimplente</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(c.nextDue + "T00:00:00").toLocaleDateString("pt-BR")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </>
  );
}
