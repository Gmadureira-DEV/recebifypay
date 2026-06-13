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
import { Plus, Search, Edit, Send } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getEffectiveUserId } from "@/lib/tenant";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { sendWhatsAppServerFn } from "@/lib/whatsapp";

export const Route = createFileRoute("/dashboard/clientes")({
  component: ClientesPage,
});

type Client = {
  id: string;
  name: string;
  phone: string;
  email: string;
  amount: number;
  status: string;
  due_date: string;
  created_at: string;
};

function ClientesPage() {
  const { user } = useAuth();
  const userId = getEffectiveUserId(user?.id);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "paid" | "sent" | "canceled">("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const sendWhatsApp = useServerFn(sendWhatsAppServerFn);
  const [billingClientId, setBillingClientId] = useState<string | null>(null);
  
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    amount: "",
    due_date: "",
    status: "pending",
  });

  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    email: "",
    amount: "",
    due_date: "",
    status: "pending",
  });

  const load = async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("users_clients")
      .select("id, name, phone, email, amount, status, due_date, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) {
      toast.error("Não foi possível carregar clientes.");
      return;
    }
    setClients((data as Client[]) ?? []);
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
    if (!userId) return;
    if (!form.name.trim()) return toast.error("Informe o nome do cliente.");
    if (!form.email.trim()) return toast.error("Informe o e-mail do cliente.");
    if (!form.phone.trim()) return toast.error("Informe o telefone do cliente.");
    if (!form.amount.trim() || isNaN(Number(form.amount))) {
      return toast.error("Informe um valor de cobrança válido.");
    }
    if (!form.due_date) return toast.error("Informe a data de vencimento.");

    setSaving(true);
    const { error } = await supabase.from("users_clients").insert({
      user_id: userId,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      amount: Number(form.amount),
      status: form.status,
      due_date: form.due_date,
    });
    setSaving(false);
    if (error) return toast.error("Não foi possível salvar o cliente: " + error.message);
    toast.success("Cliente adicionado.");
    setForm({ name: "", phone: "", email: "", amount: "", due_date: "", status: "pending" });
    setOpen(false);
    load();
  };

  const startEdit = (client: Client) => {
    setEditingClient(client);
    setEditForm({
      name: client.name,
      phone: client.phone,
      email: client.email,
      amount: String(client.amount),
      due_date: client.due_date,
      status: client.status,
    });
  };

  const updateClient = async () => {
    if (!userId || !editingClient) return;
    if (!editForm.name.trim()) return toast.error("Informe o nome do cliente.");
    if (!editForm.email.trim()) return toast.error("Informe o e-mail do cliente.");
    if (!editForm.phone.trim()) return toast.error("Informe o telefone do cliente.");
    if (!editForm.amount.trim() || isNaN(Number(editForm.amount))) {
      return toast.error("Informe um valor de cobrança válido.");
    }
    if (!editForm.due_date) return toast.error("Informe a data de vencimento.");

    setSaving(true);
    const { error } = await supabase
      .from("users_clients")
      .update({
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        amount: Number(editForm.amount),
        status: editForm.status,
        due_date: editForm.due_date,
      })
      .eq("id", editingClient.id)
      .eq("user_id", userId);
    setSaving(false);
    if (error) return toast.error("Não foi possível atualizar o cliente: " + error.message);
    toast.success("Cliente atualizado.");
    setEditingClient(null);
    load();
  };

  const handleCobrar = async (client: Client) => {
    setBillingClientId(client.id);
    const message = `Olá, ${client.name}! Segue o lembrete da sua cobrança no valor de R$ ${Number(client.amount).toFixed(2).replace(".", ",")}, com vencimento em ${formatDate(client.due_date)}. Agradecemos a parceria!`;

    toast.loading("Disparando mensagem de cobrança pelo WhatsApp...", { id: "whats-send" });
    try {
      const res = await sendWhatsApp({
        data: {
          phone: client.phone,
          message,
          clientId: client.id,
        },
      });

      if (res?.success) {
        toast.success("Mensagem enviada com sucesso!", { id: "whats-send" });
        await supabase
          .from("users_clients")
          .update({ status: "sent" })
          .eq("id", client.id);

        load();
      } else {
        toast.error(`Falha no envio: ${res?.error || "Erro desconhecido"}`, { id: "whats-send" });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro de rede ao enviar WhatsApp.", { id: "whats-send" });
    } finally {
      setBillingClientId(null);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
  };

  const formatDate = (val: string) => {
    if (!val) return "—";
    const parts = val.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return new Date(val).toLocaleDateString("pt-BR");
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
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader><DialogTitle>Novo cliente</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Nome</Label>
                  <Input
                    className="col-span-3"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Nome completo"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">E-mail</Label>
                  <Input
                    className="col-span-3"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="cliente@email.com"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Telefone</Label>
                  <Input
                    className="col-span-3"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="DDD + número"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Valor</Label>
                  <Input
                    className="col-span-3"
                    type="number"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Vencimento</Label>
                  <Input
                    className="col-span-3"
                    type="date"
                    value={form.due_date}
                    onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Status</Label>
                  <select
                    className="col-span-3 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    <option value="pending">Pendente</option>
                    <option value="paid">Pago</option>
                    <option value="sent">Enviado</option>
                    <option value="canceled">Cancelado</option>
                  </select>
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
            <div className="flex gap-2 flex-wrap">
              {([
                ["all", "Todos"],
                ["pending", "Pendentes"],
                ["sent", "Enviados"],
                ["paid", "Pagos"],
                ["canceled", "Cancelados"],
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
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead className="w-[180px] text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                      {loading ? "Carregando…" : "Nenhum cliente cadastrado."}
                    </TableCell>
                  </TableRow>
                ) : list.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.phone}</TableCell>
                    <TableCell className="text-muted-foreground">{c.email}</TableCell>
                    <TableCell className="font-medium">{formatCurrency(c.amount)}</TableCell>
                    <TableCell>
                      {c.status === "paid" && (
                        <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0">Pago</Badge>
                      )}
                      {c.status === "pending" && (
                        <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 border-0">Pendente</Badge>
                      )}
                      {c.status === "sent" && (
                        <Badge className="bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 border-0">Enviado</Badge>
                      )}
                      {c.status === "canceled" && (
                        <Badge className="bg-slate-500/15 text-slate-700 hover:bg-slate-500/15 border-0">Cancelado</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(c.due_date)}</TableCell>
                    <TableCell className="text-right">
                      {c.status === "paid" ? (
                        <span className="text-xs font-semibold text-emerald-600 mr-2 bg-emerald-500/10 px-2 py-1 rounded-md">Paga</span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 border-primary/40 text-primary hover:bg-primary/15 hover:text-primary transition-all mr-2 px-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1"
                          onClick={() => handleCobrar(c)}
                          disabled={billingClientId === c.id}
                        >
                          <Send className="h-3 w-3" />
                          {billingClientId === c.id ? "Enviando" : "Cobrar"}
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => startEdit(c)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {/* Edit Client Dialog */}
      <Dialog open={!!editingClient} onOpenChange={(open) => !open && setEditingClient(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader><DialogTitle>Editar cliente</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Nome</Label>
              <Input
                className="col-span-3"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">E-mail</Label>
              <Input
                className="col-span-3"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Telefone</Label>
              <Input
                className="col-span-3"
                value={editForm.phone}
                onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Valor</Label>
              <Input
                className="col-span-3"
                type="number"
                step="0.01"
                value={editForm.amount}
                onChange={(e) => setEditForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Vencimento</Label>
              <Input
                className="col-span-3"
                type="date"
                value={editForm.due_date}
                onChange={(e) => setEditForm((f) => ({ ...f, due_date: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Status</Label>
              <select
                className="col-span-3 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                value={editForm.status}
                onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
              >
                <option value="pending">Pendente</option>
                <option value="paid">Pago</option>
                <option value="sent">Enviado</option>
                <option value="canceled">Cancelado</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingClient(null)}>Cancelar</Button>
            <Button disabled={saving} onClick={updateClient} className="gradient-primary text-primary-foreground">
              {saving ? "Salvando…" : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
