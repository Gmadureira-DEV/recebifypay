import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Calendar } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/dashboard/cobrancas")({
  component: CobrancasPage,
});

type ChargeStatus = "paid" | "pending" | "overdue" | "sent";

type Charge = {
  id: string;
  client: string;
  description: string;
  amount: number;
  due: string;
  status: ChargeStatus;
};

const MOCK: Charge[] = [
  { id: "1", client: "Maria Silva", description: "Mensalidade Maio", amount: 149.9, due: "2026-05-05", status: "paid" },
  { id: "2", client: "João Pereira", description: "Plano Básico Maio", amount: 79.9, due: "2026-05-10", status: "overdue" },
  { id: "3", client: "Ana Costa", description: "Personal Trainer Maio", amount: 299.0, due: "2026-05-15", status: "pending" },
  { id: "4", client: "Carlos Mendes", description: "Mensalidade Maio", amount: 149.9, due: "2026-05-20", status: "sent" },
  { id: "5", client: "Beatriz Souza", description: "Plano Básico Abril", amount: 79.9, due: "2026-04-08", status: "overdue" },
  { id: "6", client: "Rafael Lima", description: "Consultoria Maio", amount: 450.0, due: "2026-05-12", status: "paid" },
  { id: "7", client: "Maria Silva", description: "Mensalidade Junho", amount: 149.9, due: "2026-06-05", status: "pending" },
];

const STATUS_MAP: Record<ChargeStatus, { label: string; className: string }> = {
  paid: { label: "Pago", className: "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0" },
  pending: { label: "Pendente", className: "bg-amber-500/20 text-amber-700 hover:bg-amber-500/20 border-0" },
  overdue: { label: "Atrasado", className: "bg-destructive/15 text-destructive hover:bg-destructive/15 border-0" },
  sent: { label: "Enviado", className: "bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 border-0" },
};

function CobrancasPage() {
  const [filter, setFilter] = useState<"all" | ChargeStatus>("all");
  const [open, setOpen] = useState(false);

  const list = useMemo(
    () => MOCK.filter((c) => filter === "all" || c.status === filter),
    [filter]
  );

  const fmt = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

  return (
    <>
      <DashboardHeader
        title="Cobranças"
        subtitle="Crie, envie e acompanhe todas as cobranças."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
                <Plus className="mr-1 h-4 w-4" /> Nova cobrança
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nova cobrança</DialogTitle></DialogHeader>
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
          <div className="flex flex-wrap gap-2">
            {([
              ["all", "Todas"], ["paid", "Pagas"], ["pending", "Pendentes"],
              ["sent", "Enviadas"], ["overdue", "Atrasadas"],
            ] as const).map(([k, l]) => (
              <Badge
                key={k}
                variant={filter === k ? "default" : "outline"}
                className={`cursor-pointer ${filter === k ? "gradient-primary text-primary-foreground border-0" : ""}`}
                onClick={() => setFilter(k)}
              >{l}</Badge>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                      Nenhuma cobrança encontrada.
                    </TableCell>
                  </TableRow>
                ) : list.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.client}</TableCell>
                    <TableCell className="text-muted-foreground">{c.description}</TableCell>
                    <TableCell className="font-semibold">{fmt(c.amount)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3 w-3" />
                        {new Date(c.due + "T00:00:00").toLocaleDateString("pt-BR")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_MAP[c.status].className}>{STATUS_MAP[c.status].label}</Badge>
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
