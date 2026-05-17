import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "./dashboard.index";
import { Plus, Calendar } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/cobrancas")({
  component: CobrancasPage,
});

type Charge = {
  id: string;
  description: string | null;
  amount: number;
  due_date: string | null;
  status: string;
  created_at: string;
  client_id: string | null;
  clients?: { name: string } | null;
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pendente", sent: "Enviado", paid: "Pago", overdue: "Atrasado",
};

function CobrancasPage() {
  const { user } = useAuth();
  const [charges, setCharges] = useState<Charge[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "paid" | "overdue">("all");
  const [open, setOpen] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    let q = supabase
      .from("charges")
      .select("id, description, amount, due_date, status, created_at, client_id, clients(name)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (filter !== "all") q = q.eq("status", filter);
    const { data, error } = await q;
    if (error) toast.error(error.message);
    else setCharges((data as unknown as Charge[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user, filter]);

  const stats = useMemo(() => {
    const total = charges.reduce((s, c) => s + Number(c.amount), 0);
    const paid = charges.filter(c => c.status === "paid");
    const pending = charges.filter(c => c.status === "pending" || c.status === "sent");
    const overdue = charges.filter(c => c.status === "overdue");
    const sum = (arr: Charge[]) => arr.reduce((s, c) => s + Number(c.amount), 0);
    return {
      total: { v: total, c: charges.length },
      paid: { v: sum(paid), c: paid.length },
      pending: { v: sum(pending), c: pending.length },
      overdue: { v: sum(overdue), c: overdue.length },
    };
  }, [charges]);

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
            <NewChargeDialog onClose={() => setOpen(false)} onCreated={load} />
          </Dialog>
        }
      />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { l: "Total", v: fmt(stats.total.v), c: `${stats.total.c} cobranças` },
            { l: "Pagas", v: fmt(stats.paid.v), c: `${stats.paid.c} cobranças` },
            { l: "Pendentes", v: fmt(stats.pending.v), c: `${stats.pending.c} cobranças` },
            { l: "Atrasadas", v: fmt(stats.overdue.v), c: `${stats.overdue.c} cobranças` },
          ].map((s) => (
            <Card key={s.l} className="p-4">
              <p className="text-xs text-muted-foreground">{s.l}</p>
              <p className="mt-1 font-display text-xl font-bold">{s.v}</p>
              <p className="text-[10px] text-muted-foreground">{s.c}</p>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b p-4">
            {([
              ["all", "Todas"], ["paid", "Pagas"], ["pending", "Pendentes"], ["overdue", "Atrasadas"],
            ] as const).map(([k, l]) => (
              <Badge
                key={k}
                variant={filter === k ? "secondary" : "outline"}
                className="cursor-pointer"
                onClick={() => setFilter(k)}
              >{l}</Badge>
            ))}
          </div>
          {loading ? (
            <p className="p-6 text-sm text-muted-foreground">Carregando...</p>
          ) : charges.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-display text-lg font-semibold">Nenhuma cobrança ainda</p>
              <p className="mt-1 text-sm text-muted-foreground">Crie sua primeira cobrança no botão acima.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Cliente</th>
                    <th className="px-5 py-3 font-medium">Descrição</th>
                    <th className="px-5 py-3 font-medium">Valor</th>
                    <th className="px-5 py-3 font-medium">Vencimento</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {charges.map((c) => (
                    <tr key={c.id} className="border-t hover:bg-muted/30">
                      <td className="px-5 py-3 font-medium">{c.clients?.name ?? "—"}</td>
                      <td className="px-5 py-3 text-muted-foreground">{c.description ?? "—"}</td>
                      <td className="px-5 py-3 font-semibold">{fmt(Number(c.amount))}</td>
                      <td className="px-5 py-3 text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3 w-3" />
                          {c.due_date ? new Date(c.due_date + "T00:00:00").toLocaleDateString("pt-BR") : "—"}
                        </span>
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={STATUS_LABEL[c.status] ?? c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function NewChargeDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { user } = useAuth();
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ client_id: "", description: "", amount: "", due_date: "" });

  useEffect(() => {
    if (!user) return;
    supabase.from("clients").select("id, name").eq("user_id", user.id).order("name").then(({ data }) => {
      setClients((data as { id: string; name: string }[]) ?? []);
    });
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("charges").insert({
      user_id: user.id,
      client_id: form.client_id || null,
      description: form.description || null,
      amount: Number(form.amount),
      due_date: form.due_date || null,
      status: "pending",
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Cobrança criada!");
    onCreated();
    onClose();
  };

  return (
    <DialogContent className="max-w-md">
      <DialogHeader><DialogTitle>Nova cobrança</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label>Cliente *</Label>
          {clients.length === 0 ? (
            <p className="text-xs text-muted-foreground">Cadastre um cliente antes.</p>
          ) : (
            <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v })}>
              <SelectTrigger><SelectValue placeholder="Selecione um cliente" /></SelectTrigger>
              <SelectContent>
                {clients.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div>
          <Label>Descrição</Label>
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Valor (R$) *</Label>
            <Input required type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div>
            <Label>Vencimento *</Label>
            <Input required type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={saving || !form.client_id} className="gradient-primary text-primary-foreground">
            {saving ? "Criando..." : "Criar cobrança"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
