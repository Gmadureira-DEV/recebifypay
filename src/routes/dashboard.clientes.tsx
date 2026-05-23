import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getEffectiveUserId } from "@/lib/tenant";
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
  status: string;
  due_day: number | null;
};

function ClientesPage() {
  const { user } = useAuth();
  const userId = getEffectiveUserId(user?.id);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "overdue">("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", plan_name: "" });

  const load = async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("clients")
      .select("id, name, phone, email, plan_name, status, due_day")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) {
      toast.error("Não foi possível carregar clientes.");
      return;
    }
    setClients(data ?? []);
  };

  useEffect(() => {
    load();
  }, [userId]);

  const list = useMemo(() => {
    return clients.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      if (search.trim() && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [clients, search, filter]);

  const addClient = async () => {
    if (!userId || !form.name.trim()) return toast.error("Informe o nome do cliente.");
    setSaving(true);
    const { error } = await supabase.from("clients").insert({
      user_id: userId,
      name: form.name.trim(),
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      plan_name: form.plan_name.trim() || null,
      status: "active",
    });
    setSaving(false);
    if (error) return toast.error("Não foi possível salvar o cliente.");
    toast.success("Cliente adicionado.");
    setForm({ name: "", phone: "", email: "", plan_name: "" });
    setOpen(false);
    load();
  };

  return (
    <>
      <DashboardHeader
        title="Clientes"
        subtitle={loading ? "Carregando…" : `${list.length} ${list.length === 1 ? "cliente" : "clientes"}`}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
                <Plus className="mr-1 h-4 w-4" /> Novo cliente
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo cliente</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Nome</Label>
                  <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Telefone</Label>
                  <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>E-mail</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Plano</Label>
                  <Input value={form.plan_name} onChange={(e) => setForm((f) => ({ ...f, plan_name: e.target.value }))} />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button disabled={saving} onClick={addClient} className="gradient-primary text-primary-foreground">
                  {saving ? "Salvando…" : "Salvar"}
                </Button>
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
                  <TableHead>Vencimento (dia)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                      {loading ? "Carregando…" : "Nenhum cliente cadastrado. Adicione o primeiro."}
                    </TableCell>
                  </TableRow>
                ) : list.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.phone ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{c.email ?? "—"}</TableCell>
                    <TableCell>{c.plan_name ?? "—"}</TableCell>
                    <TableCell>
                      {c.status === "active" ? (
                        <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0">Ativo</Badge>
                      ) : (
                        <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/15 border-0">Inadimplente</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{c.due_day ?? "—"}</TableCell>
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
