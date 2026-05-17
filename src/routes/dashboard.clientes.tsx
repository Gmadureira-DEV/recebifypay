import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Search, Phone, Mail, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/clientes")({
  component: ClientesPage,
});

type Client = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  plan_name: string | null;
  plan_value: number | null;
  due_day: number | null;
  status: string;
  notes: string | null;
};

function ClientesPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "overdue">("all");
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Client | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    let q = supabase.from("clients").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    if (search.trim()) q = q.ilike("name", `%${search.trim()}%`);
    if (statusFilter !== "all") q = q.eq("status", statusFilter);
    const { data, error } = await q;
    if (error) toast.error(error.message);
    else setClients((data as Client[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user, statusFilter]);
  useEffect(() => {
    const t = setTimeout(() => load(), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [search]);

  const handleDelete = async () => {
    if (!toDelete) return;
    const { error } = await supabase.from("clients").delete().eq("id", toDelete.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Cliente removido");
      setClients((c) => c.filter((x) => x.id !== toDelete.id));
    }
    setToDelete(null);
  };

  return (
    <>
      <DashboardHeader
        title="Clientes"
        subtitle={`${clients.length} ${clients.length === 1 ? "cliente cadastrado" : "clientes cadastrados"}`}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
                <Plus className="mr-1 h-4 w-4" /> Novo cliente
              </Button>
            </DialogTrigger>
            <NewClientDialog onClose={() => setOpen(false)} onCreated={load} />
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
                  variant={statusFilter === k ? "secondary" : "outline"}
                  className="cursor-pointer"
                  onClick={() => setStatusFilter(k)}
                >{l}</Badge>
              ))}
            </div>
          </div>
        </Card>

        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : clients.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="font-display text-lg font-semibold">Nenhum cliente ainda</p>
            <p className="mt-1 text-sm text-muted-foreground">Adicione seu primeiro cliente para começar a cobrar.</p>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {clients.map((c) => (
              <Card key={c.id} className="group p-5 transition-all hover:shadow-elegant hover:-translate-y-0.5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="gradient-primary text-sm font-bold text-primary-foreground">
                        {c.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{c.name}</p>
                      <StatusPill status={c.status} />
                    </div>
                  </div>
                  <Button
                    variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setToDelete(c)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                  {c.phone && <p className="flex items-center gap-2"><Phone className="h-3 w-3" /> {c.phone}</p>}
                  {c.email && <p className="flex items-center gap-2"><Mail className="h-3 w-3" /> {c.email}</p>}
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-4">
                  <div>
                    <p className="text-[10px] text-muted-foreground">Plano</p>
                    <p className="font-display text-sm font-bold">{c.plan_name ?? "—"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground">Valor</p>
                    <p className="text-sm font-semibold">
                      {c.plan_value != null ? `R$ ${Number(c.plan_value).toFixed(2)}` : "—"}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover <strong>{toDelete?.name}</strong>? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function NewClientDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "", phone: "", email: "", plan_name: "", plan_value: "", due_day: "", notes: "",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("clients").insert({
      user_id: user.id,
      name: form.name,
      phone: form.phone || null,
      email: form.email || null,
      plan_name: form.plan_name || null,
      plan_value: form.plan_value ? Number(form.plan_value) : null,
      due_day: form.due_day ? Number(form.due_day) : null,
      notes: form.notes || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Cliente cadastrado!");
    onCreated();
    onClose();
  };

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>Novo cliente</DialogTitle></DialogHeader>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label>Nome *</Label>
          <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>WhatsApp</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(11) 98765-4321" />
          </div>
          <div>
            <Label>E-mail</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Label>Plano</Label>
            <Input value={form.plan_name} onChange={(e) => setForm({ ...form, plan_name: e.target.value })} placeholder="Mensalidade Premium" />
          </div>
          <div>
            <Label>Valor</Label>
            <Input type="number" step="0.01" value={form.plan_value} onChange={(e) => setForm({ ...form, plan_value: e.target.value })} />
          </div>
        </div>
        <div>
          <Label>Dia de vencimento</Label>
          <Input type="number" min={1} max={31} value={form.due_day} onChange={(e) => setForm({ ...form, due_day: e.target.value })} />
        </div>
        <div>
          <Label>Observações</Label>
          <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={saving} className="gradient-primary text-primary-foreground">
            {saving ? "Salvando..." : "Cadastrar"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { l: string; c: string }> = {
    active: { l: "Ativo", c: "bg-primary/15 text-primary" },
    overdue: { l: "Inadimplente", c: "bg-destructive/15 text-destructive" },
    pending: { l: "Pendente", c: "bg-warning/15 text-warning-foreground" },
  };
  const it = map[status] ?? { l: status, c: "bg-muted text-muted-foreground" };
  return <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${it.c}`}>{it.l}</span>;
}
