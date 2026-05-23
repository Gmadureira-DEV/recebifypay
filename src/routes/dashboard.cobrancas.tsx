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
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getEffectiveUserId } from "@/lib/tenant";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/cobrancas")({
  component: CobrancasPage,
});

type ChargeStatus = "paid" | "pending" | "overdue" | "sent";

type Charge = {
  id: string;
  description: string | null;
  amount: number;
  due_date: string | null;
  status: string;
  clients?: { name: string } | null;
};

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  paid: { label: "Pago", className: "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0" },
  pending: { label: "Pendente", className: "bg-amber-500/20 text-amber-700 hover:bg-amber-500/20 border-0" },
  overdue: { label: "Atrasado", className: "bg-destructive/15 text-destructive hover:bg-destructive/15 border-0" },
  sent: { label: "Enviado", className: "bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 border-0" },
};

function CobrancasPage() {
  const { user } = useAuth();
  const userId = getEffectiveUserId(user?.id);
  const [charges, setCharges] = useState<Charge[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | ChargeStatus>("all");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    supabase
      .from("charges")
      .select("id, description, amount, due_date, status, clients(name)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        setLoading(false);
        if (error) {
          toast.error("Não foi possível carregar cobranças.");
          return;
        }
        setCharges((data as unknown as Charge[]) ?? []);
      });
  }, [userId]);

  const list = useMemo(
    () => charges.filter((c) => filter === "all" || c.status === filter),
    [charges, filter]
  );

  const fmt = (v: number) => `R$ ${Number(v).toFixed(2).replace(".", ",")}`;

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
              <p className="text-sm text-muted-foreground">Em breve. Por enquanto, cadastre clientes e use o dashboard principal.</p>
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
                      {loading ? "Carregando…" : "Nenhuma cobrança cadastrada."}
                    </TableCell>
                  </TableRow>
                ) : list.map((c) => {
                  const st = STATUS_MAP[c.status] ?? { label: c.status, className: "" };
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.clients?.name ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{c.description ?? "—"}</TableCell>
                      <TableCell className="font-semibold">{fmt(c.amount)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {c.due_date ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3 w-3" />
                            {new Date(c.due_date + "T00:00:00").toLocaleDateString("pt-BR")}
                          </span>
                        ) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge className={st.className}>{st.label}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </>
  );
}
