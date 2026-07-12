import { createFileRoute, Link } from "@tanstack/react-router";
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
import { Plus, Search, Edit, Send, Check, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffectiveUserId } from "@/lib/tenant";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { sendWhatsAppServerFn } from "@/lib/whatsapp";
import { canAccessFeatureClient } from "@/lib/gating";
import { confirmPaymentServerFn, generateAndSendReceiptServerFn } from "@/lib/receipts";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/dashboard/clientes")({
  component: ClientesPage,
});

type ChargeWithClient = {
  id: string;
  client_id: string | null;
  amount: number;
  status: string;
  due_date: string;
  paid_at: string | null;
  mercadopago_payment_id: string | null;
  pix_copy_paste: string | null;
  pix_qr_code: string | null;
  created_at: string;
  users_clients: {
    id: string;
    name: string;
    phone: string;
    email: string;
  } | null;
  receipts?: {
    id: string;
    receipt_number: string;
    status: string;
    sent_at: string | null;
  }[];
};

function ClientesPage() {
  const { user, profile } = useAuth();
  const userId = useEffectiveUserId(user?.id);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "sent" | "paid" | "overdue" | "cancelled">("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const sendWhatsApp = useServerFn(sendWhatsAppServerFn);
  const confirmPayment = useServerFn(confirmPaymentServerFn);
  const generateAndSendReceipt = useServerFn(generateAndSendReceiptServerFn);
  const [billingClientId, setBillingClientId] = useState<string | null>(null);
  const [sendingReceiptId, setSendingReceiptId] = useState<string | null>(null);
  
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    amount: "",
    due_date: "",
    status: "pending",
    isRecurring: false,
    due_day_recurring: "10",
    tags: "",
  });

  const [editingCharge, setEditingCharge] = useState<ChargeWithClient | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    email: "",
    amount: "",
    due_date: "",
    status: "pending",
    isRecurring: false,
    due_day_recurring: "10",
    tags: "",
  });

  const hasTagsAccess = canAccessFeatureClient(profile, "client_tags");
  const hasRecurringAccess = canAccessFeatureClient(profile, "recurring_billing");
  const hasExportAccess = canAccessFeatureClient(profile, "export_excel");

  const { data: rawCharges = [], isLoading: isLoadingCharges, refetch: refetchCharges } = useQuery({
    queryKey: ["charges-with-clients", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("charges")
        .select(`
          id,
          client_id,
          amount,
          status,
          due_date,
          paid_at,
          mercadopago_payment_id,
          pix_copy_paste,
          pix_qr_code,
          created_at,
          users_clients (
            id,
            name,
            phone,
            email
          ),
          receipts (
            id,
            receipt_number,
            status,
            sent_at
          )
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data as any) ?? [];
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });

  const { data: clientTags = {}, isLoading: isLoadingTags, refetch: refetchTags } = useQuery({
    queryKey: ["client-tags", userId],
    queryFn: async () => {
      if (!userId) return {};
      const { data, error } = await supabase
        .from("client_tags")
        .select(`
          client_id,
          tags!inner (
            name,
            user_id
          )
        `)
        .eq("tags.user_id", userId);

      if (error) throw error;
      
      const tagMap: Record<string, string[]> = {};
      if (data) {
        data.forEach((item: any) => {
          const cid = item.client_id;
          const tagName = (item.tags as any)?.name;
          if (cid && tagName) {
            if (!tagMap[cid]) tagMap[cid] = [];
            tagMap[cid].push(tagName);
          }
        });
      }
      return tagMap;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });

  const { data: recurringTemplates = {}, isLoading: isLoadingTemplates, refetch: refetchTemplates } = useQuery({
    queryKey: ["recurring-templates", userId],
    queryFn: async () => {
      if (!userId) return {};
      const { data, error } = await supabase
        .from("recurring_templates")
        .select("client_id, amount, due_day, status")
        .eq("user_id", userId);

      if (error) throw error;

      const recurMap: Record<string, { amount: number; due_day: number; status: string }> = {};
      if (data) {
        data.forEach((item: any) => {
          if (item.client_id) {
            recurMap[item.client_id] = {
              amount: item.amount,
              due_day: item.due_day,
              status: item.status
            };
          }
        });
      }
      return recurMap;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });

  const charges = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    return rawCharges.map((c: any) => {
      const isPastDue = c.due_date && c.due_date < todayStr;
      const isUnpaid = c.status !== "paid" && c.status !== "canceled" && c.status !== "cancelled";
      if (isPastDue && isUnpaid && c.status !== "overdue") {
        return { ...c, status: "overdue" };
      }
      return c;
    });
  }, [rawCharges]);

  const loading = isLoadingCharges || isLoadingTags || isLoadingTemplates;

  const load = async () => {
    await Promise.all([
      refetchCharges(),
      refetchTags(),
      refetchTemplates()
    ]);
  };

  const list = useMemo(() => {
    return charges.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      const clientName = c.users_clients?.name || "";
      if (search.trim() && !clientName.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [charges, search, filter]);

  const saveClientTags = async (clientId: string, tagsString: string) => {
    if (!userId) return;
    // Delete existing client tags link
    await supabase
      .from("client_tags")
      .delete()
      .eq("client_id", clientId);

    const tagNames = tagsString
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    if (tagNames.length === 0) return;

    for (const name of tagNames) {
      // Find or insert tag
      const { data: existingTag } = await supabase
        .from("tags")
        .select("id")
        .eq("user_id", userId)
        .eq("name", name)
        .maybeSingle();

      let tagId;
      if (existingTag) {
        tagId = existingTag.id;
      } else {
        const { data: newTag, error: insertErr } = await supabase
          .from("tags")
          .insert({ user_id: userId, name })
          .select("id")
          .single();
        if (!insertErr && newTag) {
          tagId = newTag.id;
        }
      }

      // Link client to tag
      if (tagId) {
        await supabase
          .from("client_tags")
          .insert({ client_id: clientId, tag_id: tagId });
      }
    }
  };

  const addClient = async () => {
    if (!userId) return;
    const nameTrimmed = form.name.trim();
    const phoneTrimmed = form.phone.trim();
    const emailTrimmed = form.email.trim();

    if (!nameTrimmed) return toast.error("Informe o nome do cliente.");
    if (!phoneTrimmed) return toast.error("Informe o telefone do cliente.");
    if (!form.amount.trim() || isNaN(Number(form.amount))) {
      return toast.error("Informe um valor de cobrança válido.");
    }
    if (!form.due_date) return toast.error("Informe a data de vencimento.");

    setSaving(true);
    try {
      // 1. Check if client already exists under this user
      let clientId;
      let existing = null;

      if (emailTrimmed) {
        const { data } = await supabase
          .from("users_clients")
          .select("id")
          .eq("user_id", userId)
          .eq("email", emailTrimmed)
          .maybeSingle();
        existing = data;
      } else {
        const { data } = await supabase
          .from("users_clients")
          .select("id")
          .eq("user_id", userId)
          .eq("phone", phoneTrimmed)
          .maybeSingle();
        existing = data;
      }

      let isNewCustomer = false;
      if (existing) {
        clientId = existing.id;
      } else {
        const { data: newClient, error: clientErr } = await supabase
          .from("users_clients")
          .insert({
            user_id: userId,
            name: nameTrimmed,
            email: emailTrimmed || null,
            phone: phoneTrimmed,
          })
          .select("id")
          .single();

        if (clientErr) throw clientErr;
        clientId = newClient.id;
        isNewCustomer = true;
      }

      // 2. Create the charge linked to the client
      const isPaidStatus = form.status === "paid";
      const { data: newCharge, error: chargeErr } = await supabase
        .from("charges")
        .insert({
          user_id: userId,
          client_id: clientId,
          amount: Number(form.amount),
          status: form.status,
          due_date: form.due_date,
          paid_at: isPaidStatus ? new Date().toISOString() : null,
        })
        .select("id")
        .single();

      if (chargeErr) throw chargeErr;

      // Trigger automatic receipt logic if payment is already paid
      if (isPaidStatus && newCharge) {
        await confirmPayment({ data: { chargeId: newCharge.id } }).catch((err) =>
          console.error("Auto-receipt creation error:", err)
        );
      }

      // 3. Save tags (Pro)
      if (hasTagsAccess && form.tags.trim()) {
        await saveClientTags(clientId, form.tags);
      }

      // 4. Save recurring template (Business)
      if (hasRecurringAccess && form.isRecurring) {
        await supabase
          .from("recurring_templates")
          .insert({
            user_id: userId,
            client_id: clientId,
            amount: Number(form.amount),
            due_day: Number(form.due_day_recurring || 10),
            status: "active"
          });
      }

      // 5. Track client added and invoice created
      import("@/lib/pixel").then(({
        trackCustomerAdded,
        trackInvoiceCreated,
        trackPixGenerated,
        trackFirstInvoicePaid,
      }) => {
        if (isNewCustomer) {
          trackCustomerAdded({ customer_name: nameTrimmed, timestamp: Date.now() });
        }

        const isFirstInvoice = charges.length === 0;
        trackInvoiceCreated({
          value: Number(form.amount),
          currency: "BRL",
          is_first_invoice: isFirstInvoice,
          timestamp: Date.now(),
        });

        trackPixGenerated({
          value: Number(form.amount),
          currency: "BRL",
          timestamp: Date.now(),
        });

        if (isPaidStatus) {
          const hasAnyPaidBefore = charges.some((c) => c.status === "paid");
          if (!hasAnyPaidBefore) {
            trackFirstInvoicePaid({
              value: Number(form.amount),
              currency: "BRL",
              timestamp: Date.now(),
            });
          }
        }
      }).catch((err) => console.error("Tracking error:", err));

      toast.success("Cliente e cobrança registrados com sucesso!");
      setForm({
        name: "",
        phone: "",
        email: "",
        amount: "",
        due_date: "",
        status: "pending",
        isRecurring: false,
        due_day_recurring: "10",
        tags: ""
      });
      setOpen(false);
      load();
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao salvar dados: " + (err.message || err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (charge: ChargeWithClient) => {
    const clientRecur = recurringTemplates[charge.client_id || ""];
    setEditingCharge(charge);
    setEditForm({
      name: charge.users_clients?.name || "",
      phone: charge.users_clients?.phone || "",
      email: charge.users_clients?.email || "",
      amount: String(charge.amount),
      due_date: charge.due_date || "",
      status: charge.status,
      isRecurring: !!clientRecur,
      due_day_recurring: clientRecur ? String(clientRecur.due_day) : "10",
      tags: clientTags[charge.client_id || ""]?.join(", ") || "",
    });
  };

  const updateClient = async () => {
    if (!userId || !editingCharge) return;
    const nameTrimmed = editForm.name.trim();
    const phoneTrimmed = editForm.phone.trim();
    const emailTrimmed = editForm.email.trim();

    if (!nameTrimmed) return toast.error("Informe o nome do cliente.");
    if (!phoneTrimmed) return toast.error("Informe o telefone do cliente.");
    if (!editForm.amount.trim() || isNaN(Number(editForm.amount))) {
      return toast.error("Informe um valor de cobrança válido.");
    }
    if (!editForm.due_date) return toast.error("Informe a data de vencimento.");

    setSaving(true);
    try {
      const clientId = editingCharge.client_id;
      // 1. Update client cadastral details
      if (clientId) {
        const { error: clientErr } = await supabase
          .from("users_clients")
          .update({
            name: nameTrimmed,
            email: emailTrimmed || null,
            phone: phoneTrimmed,
          })
          .eq("id", clientId)
          .eq("user_id", userId);

        if (clientErr) throw clientErr;

        // Save tags (Pro)
        if (hasTagsAccess) {
          await saveClientTags(clientId, editForm.tags);
        }

        // Save recurring templates (Business)
        if (hasRecurringAccess) {
          if (editForm.isRecurring) {
            const { data: existingRecur } = await supabase
              .from("recurring_templates")
              .select("id")
              .eq("client_id", clientId)
              .maybeSingle();

            if (existingRecur) {
              await supabase
                .from("recurring_templates")
                .update({
                  amount: Number(editForm.amount),
                  due_day: Number(editForm.due_day_recurring || 10),
                  status: "active"
                })
                .eq("id", existingRecur.id);
            } else {
              await supabase
                .from("recurring_templates")
                .insert({
                  user_id: userId,
                  client_id: clientId,
                  amount: Number(editForm.amount),
                  due_day: Number(editForm.due_day_recurring || 10),
                  status: "active"
                });
            }
          } else {
            await supabase
              .from("recurring_templates")
              .delete()
              .eq("client_id", clientId);
          }
        }
      }

      // 2. Update charge details
      const isPaidStatus = editForm.status === "paid";
      const updatedPaidAt = isPaidStatus
        ? (editingCharge.paid_at || new Date().toISOString())
        : null;

      const { error: chargeErr } = await supabase
        .from("charges")
        .update({
          amount: Number(editForm.amount),
          status: editForm.status,
          due_date: editForm.due_date,
          paid_at: updatedPaidAt,
        })
        .eq("id", editingCharge.id)
        .eq("user_id", userId);

      if (chargeErr) throw chargeErr;

      // Trigger automatic receipt logic if payment status transitioned to paid
      if (isPaidStatus && editingCharge.status !== "paid") {
        await confirmPayment({ data: { chargeId: editingCharge.id } }).catch((err) =>
          console.error("Auto-receipt update error:", err)
        );
      }

      if (isPaidStatus && editingCharge.status !== "paid") {
        const hasAnyPaidBefore = charges.some((c) => c.status === "paid" && c.id !== editingCharge.id);
        if (!hasAnyPaidBefore) {
          import("@/lib/pixel").then(({ trackFirstInvoicePaid }) => {
            trackFirstInvoicePaid({
              value: Number(editForm.amount),
              currency: "BRL",
              timestamp: Date.now(),
            });
          }).catch((err) => console.error(err));
        }
      }

      toast.success("Dados atualizados com sucesso.");
      setEditingCharge(null);
      load();
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao atualizar: " + (err.message || err));
    } finally {
      setSaving(false);
    }
  };

  const handleCobrar = async (charge: ChargeWithClient) => {
    if (!userId || !charge.users_clients) return;
    setBillingClientId(charge.id);

    toast.loading("Disparando mensagem de cobrança pelo WhatsApp...", { id: "whats-send" });
    try {
      const res = await sendWhatsApp({
        data: {
          phone: charge.users_clients.phone,
          message: "",
          clientId: charge.users_clients.id,
          chargeId: charge.id,
        },
      });

      if (res?.success) {
        toast.success("Mensagem enviada com sucesso!", { id: "whats-send" });
        import("@/lib/pixel").then(({ trackBillingSent }) => {
          trackBillingSent({
            value: Number(charge.amount),
            currency: "BRL",
            charge_id: charge.id,
            timestamp: Date.now(),
          });
        }).catch((err) => console.error("Failed to track BillingSent:", err));

        await supabase
          .from("charges")
          .update({ status: "sent" })
          .eq("id", charge.id)
          .eq("user_id", userId);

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

  const handleMarcarComoPago = async (charge: ChargeWithClient) => {
    if (!userId) return;
    toast.loading("Registrando pagamento...", { id: "paid-action" });
    try {
      const res = await confirmPayment({ data: { chargeId: charge.id } }) as any;
      if (!res.success) throw new Error(res.error || "Erro ao registrar pagamento.");

      const hasAnyPaidBefore = charges.some((c) => c.status === "paid" && c.id !== charge.id);
      if (!hasAnyPaidBefore) {
        import("@/lib/pixel").then(({ trackFirstInvoicePaid }) => {
          trackFirstInvoicePaid({
            value: Number(charge.amount),
            currency: "BRL",
            timestamp: Date.now(),
          });
        }).catch((err) => console.error(err));
      }

      toast.success(`Pagamento registrado com sucesso!`, { id: "paid-action" });
      load();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao registrar pagamento.", { id: "paid-action" });
    }
  };

  const handleSendReceipt = async (charge: ChargeWithClient) => {
    const hasConfirmed = window.confirm(`Deseja gerar e enviar o recibo para o cliente pelo WhatsApp?`);
    if (!hasConfirmed) return;

    setSendingReceiptId(charge.id);
    toast.loading("Gerando e enviando recibo...", { id: "send-receipt" });
    try {
      const res = await generateAndSendReceipt({ data: { chargeId: charge.id } }) as any;
      if (res.success) {
        toast.success("Recibo gerado e enviado com sucesso!", { id: "send-receipt" });
        load();
      } else {
        toast.error(`Falha ao gerar/enviar: ${res.error || "Erro desconhecido"}`, { id: "send-receipt" });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao processar recibo.", { id: "send-receipt" });
    } finally {
      setSendingReceiptId(null);
    }
  };

  const handleDelete = async (charge: ChargeWithClient) => {
    if (!userId) return;
    if (!confirm(`Tem certeza que deseja excluir esta cobrança?`)) {
      return;
    }
    toast.loading("Excluindo cobrança...", { id: "delete-action" });
    try {
      const { error } = await supabase
        .from("charges")
        .delete()
        .eq("id", charge.id)
        .eq("user_id", userId);

      if (error) throw error;
      toast.success("Cobrança excluída com sucesso!", { id: "delete-action" });
      load();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao excluir cobrança.", { id: "delete-action" });
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
  };

  const formatDate = (val: string) => {
    if (!val) return "—";
    try {
      const date = new Date(val);
      if (isNaN(date.getTime())) return "—";
      const year = date.getUTCFullYear();
      if (year < 2000 || year > 2100) {
        return "—";
      }
      return date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    } catch {
      return "—";
    }
  };

  const handleExportCSV = () => {
    if (!hasExportAccess) {
      toast.error("A exportação de dados (Excel/CSV) é exclusiva para os planos PRO e Business.");
      return;
    }

    if (charges.length === 0) {
      toast.error("Nenhuma cobrança para exportar.");
      return;
    }

    const headers = ["Cliente", "Telefone", "E-mail", "Valor", "Status", "Vencimento", "Recorrente", "Tags"];
    const rows = charges.map((c) => {
      const isRecur = recurringTemplates[c.client_id || ""] ? "Sim" : "Não";
      const tags = clientTags[c.client_id || ""]?.join("; ") || "";
      return [
        c.users_clients?.name ?? "",
        c.users_clients?.phone ?? "",
        c.users_clients?.email ?? "",
        c.amount,
        c.status,
        c.due_date ?? "",
        isRecur,
        tags
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) => row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `recebifypay_cobrancas_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Cobranças exportadas com sucesso!");
  };

  return (
    <>
      <DashboardHeader
        title="Clientes"
        subtitle={loading ? "Carregando…" : `${list.length} ${list.length === 1 ? "cobrança" : "cobranças"}`}
        action={
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCSV}
              className="border-primary/40 text-primary hover:bg-primary/10 transition-all font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              Exportar CSV
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gradient-primary text-primary-foreground shadow-soft">
                  <Plus className="mr-1 h-4 w-4" /> Novo cliente
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle>Novo cliente e cobrança</DialogTitle></DialogHeader>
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
                      <option value="sent">Enviado</option>
                      <option value="paid">Pago</option>
                      <option value="overdue">Atrasado</option>
                      <option value="cancelled">Cancelado</option>
                    </select>
                  </div>

                  {/* Visual Gating: Tags Input */}
                  {hasTagsAccess ? (
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label className="text-right">Etiquetas</Label>
                      <Input
                        className="col-span-3"
                        value={form.tags}
                        onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                        placeholder="VIP, Mensalista, Academia (separadas por vírgula)"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 items-center gap-4 opacity-60">
                      <Label className="text-right">Etiquetas</Label>
                      <Input
                        className="col-span-3"
                        disabled
                        placeholder="🔒 Etiquetas (Disponível no plano PRO)"
                      />
                    </div>
                  )}

                  {/* Visual Gating: Recurrence Check */}
                  {hasRecurringAccess ? (
                    <>
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label className="text-right">Recorrente</Label>
                        <div className="col-span-3 flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="isRecurring"
                            className="h-4 w-4 rounded-sm border-primary"
                            checked={form.isRecurring}
                            onChange={(e) => setForm((f) => ({ ...f, isRecurring: e.target.checked }))}
                          />
                          <Label htmlFor="isRecurring" className="cursor-pointer text-sm">Gerar automaticamente todo mês</Label>
                        </div>
                      </div>
                      {form.isRecurring && (
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label className="text-right">Vencimento (Dia)</Label>
                          <Input
                            className="col-span-3"
                            type="number"
                            min="1"
                            max="31"
                            value={form.due_day_recurring}
                            onChange={(e) => setForm((f) => ({ ...f, due_day_recurring: e.target.value }))}
                            placeholder="10"
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="grid grid-cols-4 items-center gap-4 opacity-60">
                      <Label className="text-right">Recorrente</Label>
                      <div className="col-span-3 flex items-center gap-2">
                        <input
                          type="checkbox"
                          disabled
                          className="h-4 w-4 rounded-sm"
                        />
                        <Label className="text-muted-foreground text-sm">🔒 Cobrança Recorrente (Plano BUSINESS)</Label>
                      </div>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                  <Button disabled={saving} onClick={addClient} className="gradient-primary text-primary-foreground">
                    {saving ? "Salvando…" : "Salvar"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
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
                ["overdue", "Atrasados"],
                ["cancelled", "Cancelados"],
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
                  <TableHead className="w-[240px] text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-8">
                      {loading ? "Carregando…" : "Nenhuma cobrança encontrada."}
                    </TableCell>
                  </TableRow>
                ) : list.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      <div>{c.users_clients?.name ?? "—"}</div>
                      {clientTags[c.client_id || ""]?.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {clientTags[c.client_id || ""].map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{c.users_clients?.phone ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{c.users_clients?.email ?? "—"}</TableCell>
                    <TableCell className="font-medium">
                      <div>{formatCurrency(c.amount)}</div>
                      {recurringTemplates[c.client_id || ""] && (
                        <div className="text-[10px] text-primary font-semibold mt-0.5">Recorrência ativa (Dia {recurringTemplates[c.client_id!].due_day})</div>
                      )}
                    </TableCell>
                    <TableCell>
                      {c.status === "paid" && (
                        <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0 font-medium inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Pago
                        </Badge>
                      )}
                      {c.status === "pending" && (
                        <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 border-0 font-medium inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Pendente
                        </Badge>
                      )}
                      {c.status === "sent" && (
                        <Badge className="bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 border-0 font-medium inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                          Enviado
                        </Badge>
                      )}
                      {c.status === "overdue" && (
                        <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/15 border-0 font-medium inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-destructive animate-pulse" />
                          Atrasado
                        </Badge>
                      )}
                      {(c.status === "cancelled" || c.status === "canceled") && (
                        <Badge className="bg-slate-500/15 text-slate-700 hover:bg-slate-500/15 border-0 font-medium inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                          Cancelado
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(c.due_date)}</TableCell>
                    <TableCell className="text-right">
                      {c.status === "paid" ? (
                        <div className="inline-flex items-center gap-1.5 mr-2">
                          <span className="text-xs font-semibold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-md">Paga</span>
                          {(() => {
                            const receipt = (c as any).receipts?.[0];
                            const isSent = receipt?.status === "sent";
                            const userPlan = profile?.plan || "starter";
                            
                            if (userPlan === "starter") {
                              if (!receipt || !isSent) {
                                return (
                                  <Button
                                    size="sm"
                                    className="h-8 gradient-primary text-primary-foreground text-xs font-medium cursor-pointer inline-flex items-center gap-1"
                                    onClick={() => handleSendReceipt(c)}
                                    disabled={sendingReceiptId === c.id}
                                  >
                                    <Send className="h-3 w-3" />
                                    {sendingReceiptId === c.id ? "Enviando..." : "Enviar recibo"}
                                  </Button>
                                );
                              } else {
                                return (
                                  <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="h-8 border-primary/40 text-primary hover:bg-primary/10 text-xs font-medium cursor-pointer"
                                  >
                                    <Link to="/dashboard/recibos/$receiptId" params={{ receiptId: receipt.id }}>
                                      Recibo Enviado
                                    </Link>
                                  </Button>
                                );
                              }
                            } else {
                              if (receipt) {
                                return (
                                  <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="h-8 border-primary/40 text-primary hover:bg-primary/10 text-xs font-medium cursor-pointer"
                                  >
                                    <Link to="/dashboard/recibos/$receiptId" params={{ receiptId: receipt.id }}>
                                      Recibo {isSent ? "Enviado" : "Pendente"}
                                    </Link>
                                  </Button>
                                );
                              } else {
                                return (
                                  <span className="text-[10px] text-muted-foreground italic">Processando...</span>
                                );
                              }
                            }
                          })()}
                        </div>
                      ) : c.status === "cancelled" || c.status === "canceled" ? (
                        <span className="text-xs font-semibold text-slate-500 mr-2 bg-slate-500/10 px-2.5 py-1 rounded-md">Cancelada</span>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 border-primary/40 text-primary hover:bg-primary/15 hover:text-primary transition-all mr-1.5 px-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1"
                            onClick={() => handleCobrar(c)}
                            disabled={billingClientId === c.id}
                          >
                            <Send className="h-3 w-3" />
                            {billingClientId === c.id ? "Enviando" : "Cobrar"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/15 hover:text-emerald-600 transition-all mr-1.5 px-2 text-xs font-medium cursor-pointer inline-flex items-center gap-1"
                            onClick={() => handleMarcarComoPago(c)}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Recebi
                          </Button>
                        </>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => startEdit(c)} className="mr-1">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(c)} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-4 w-4" />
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
      <Dialog open={!!editingCharge} onOpenChange={(open) => !open && setEditingCharge(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader><DialogTitle>Editar cobrança e dados do cliente</DialogTitle></DialogHeader>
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
                <option value="sent">Enviado</option>
                <option value="paid">Pago</option>
                <option value="overdue">Atrasado</option>
                <option value="cancelled">Cancelado</option>
              </select>
            </div>

            {/* Visual Gating: Tags Input */}
            {hasTagsAccess ? (
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Etiquetas</Label>
                <Input
                  className="col-span-3"
                  value={editForm.tags}
                  onChange={(e) => setEditForm((f) => ({ ...f, tags: e.target.value }))}
                  placeholder="VIP, Mensalista, Academia (separadas por vírgula)"
                />
              </div>
            ) : (
              <div className="grid grid-cols-4 items-center gap-4 opacity-60">
                <Label className="text-right">Etiquetas</Label>
                <Input
                  className="col-span-3"
                  disabled
                  placeholder="🔒 Etiquetas (Disponível no plano PRO)"
                />
              </div>
            )}

            {/* Visual Gating: Recurrence Check */}
            {hasRecurringAccess ? (
              <>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label className="text-right">Recorrente</Label>
                  <div className="col-span-3 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isRecurringEdit"
                      className="h-4 w-4 rounded-sm border-primary"
                      checked={editForm.isRecurring}
                      onChange={(e) => setEditForm((f) => ({ ...f, isRecurring: e.target.checked }))}
                    />
                    <Label htmlFor="isRecurringEdit" className="cursor-pointer text-sm">Gerar automaticamente todo mês</Label>
                  </div>
                </div>
                {editForm.isRecurring && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">Vencimento (Dia)</Label>
                    <Input
                      className="col-span-3"
                      type="number"
                      min="1"
                      max="31"
                      value={editForm.due_day_recurring}
                      onChange={(e) => setEditForm((f) => ({ ...f, due_day_recurring: e.target.value }))}
                      placeholder="10"
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="grid grid-cols-4 items-center gap-4 opacity-60">
                <Label className="text-right">Recorrente</Label>
                <div className="col-span-3 flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled
                    className="h-4 w-4 rounded-sm"
                  />
                  <Label className="text-muted-foreground text-sm">🔒 Cobrança Recorrente (Plano BUSINESS)</Label>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCharge(null)}>Cancelar</Button>
            <Button disabled={saving} onClick={updateClient} className="gradient-primary text-primary-foreground">
              {saving ? "Salvando…" : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

