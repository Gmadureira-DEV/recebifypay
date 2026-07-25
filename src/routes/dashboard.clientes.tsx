import { createFileRoute, Link } from "@tanstack/react-router";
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
      return (data as unknown as ChargeWithClient[]) || [];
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
    return charges.filter((c: any) => {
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
          const hasAnyPaidBefore = charges.some((c: any) => c.status === "paid");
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
        const hasAnyPaidBefore = charges.some((c: any) => c.status === "paid" && c.id !== editingCharge.id);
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

      const hasAnyPaidBefore = charges.some((c: any) => c.status === "paid" && c.id !== charge.id);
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
    const rows = charges.map((c: any) => {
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

    const csvContent = "sep=;\n" + [headers, ...rows]
      .map((row: any[]) => row.map((val: any) => `"${String(val ?? "").replace(/"/g, '""')}"`).join(";"))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `recebifypay_clientes_cobrancas_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 100);
    toast.success("Cobranças exportadas com sucesso!");
  };

  const paidCount = charges.filter((c: any) => c.status === "paid").length;
  const pendingCount = charges.filter((c: any) => c.status === "pending" || c.status === "sent").length;
  const overdueCount = charges.filter((c: any) => c.status === "overdue").length;
  const totalRevenue = charges.filter((c: any) => c.status === "paid").reduce((s: number, c: any) => s + Number(c.amount), 0);

  function StatusBadge({ status }: { status: string }) {
    if (status === "paid") return <span className="badge badge-success"><span className="badge-dot" />Pago</span>;
    if (status === "pending") return <span className="badge badge-warning"><span className="badge-dot" />Pendente</span>;
    if (status === "sent") return <span className="badge badge-info"><span className="badge-dot" />Enviado</span>;
    if (status === "overdue") return <span className="badge badge-danger"><span className="badge-dot" />Atrasado</span>;
    if (status === "cancelled" || status === "canceled") return <span className="badge badge-muted"><span className="badge-dot" />Cancelado</span>;
    return <span className="badge badge-muted">{status}</span>;
  }

  return (
    <main className="rp-main">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 700 }}>Clientes e Cobranças</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>
            {loading ? "Carregando..." : `${list.length} ${list.length === 1 ? "cobrança" : "cobranças"}`}
          </p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={handleExportCSV} className="btn btn-secondary btn-sm">Exportar CSV</button>
          <button onClick={() => setOpen(true)} className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>+ Adicionar</button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="stats-bar animate-fade-up">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="stats-bar-label">Recebido:</span>
          <strong className="stats-bar-value">R$ {totalRevenue.toFixed(2).replace(".", ",")}</strong>
        </div>
        <div className="stats-bar-divider" />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="stats-bar-label">Pagas:</span>
          <strong className="stats-bar-value">{paidCount}</strong>
        </div>
        <div className="stats-bar-divider" />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="stats-bar-label">Pendentes:</span>
          <strong className="stats-bar-value">{pendingCount}</strong>
        </div>
        <div className="stats-bar-divider" />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="stats-bar-label">Atrasadas:</span>
          <strong className="stats-bar-value" style={{ color: overdueCount > 0 ? "var(--danger-color)" : undefined }}>{overdueCount}</strong>
        </div>
      </div>

      {/* Search + filters */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="input-container">
          <svg className="input-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ width: 16, height: 16 }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome do cliente..." className="form-input has-icon" />
        </div>
        <div className="filter-tabs">
          {([ ["all","Todos"], ["pending","Pendentes"], ["sent","Enviados"], ["paid","Pagos"], ["overdue","Atrasados"], ["cancelled","Cancelados"] ] as const).map(([k, l]) => (
            <button key={k} className={`filter-tab${filter === k ? " active" : ""}`} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="table-wrapper animate-fade-up">
        <table className="data-table">
          <thead><tr>
            <th>Cliente</th><th>Telefone</th><th>E-mail</th><th>Valor</th><th>Status</th><th>Vencimento</th><th style={{ textAlign: "right" }}>Ações</th>
          </tr></thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--fg-muted)", padding: "32px 16px" }}>{loading ? "Carregando..." : "Nenhuma cobrança encontrada."}</td></tr>
            ) : list.map((c: any) => (
              <tr key={c.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div className="avatar-initials-sm">{(c.users_clients?.name ?? "?").split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}</div>
                    <div>
                      <strong style={{ color: "var(--fg-color)" }}>{c.users_clients?.name ?? "—"}</strong>
                      {clientTags[c.client_id || ""]?.length > 0 && (
                        <div style={{ display: "flex", gap: 4, marginTop: 2, flexWrap: "wrap" }}>
                          {clientTags[c.client_id || ""].map((tag) => <span key={tag} className="badge badge-success" style={{ fontSize: "0.62rem" }}>{tag}</span>)}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td style={{ color: "var(--fg-muted)" }}>{c.users_clients?.phone ?? "—"}</td>
                <td style={{ color: "var(--fg-muted)" }}>{c.users_clients?.email ?? "—"}</td>
                <td>
                  <strong>{formatCurrency(c.amount)}</strong>
                  {recurringTemplates[c.client_id || ""] && <div style={{ fontSize: "0.68rem", color: "var(--primary-dark)", fontWeight: 700 }}>Recorrente (Dia {recurringTemplates[c.client_id!].due_day})</div>}
                </td>
                <td><StatusBadge status={c.status} /></td>
                <td style={{ color: "var(--fg-muted)" }}>{formatDate(c.due_date)}</td>
                <td style={{ textAlign: "right" }}>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {c.status === "paid" ? (
                      (() => {
                        const receipt = (c as any).receipts?.[0];
                        const isSent = receipt?.status === "sent";
                        const userPlan = profile?.plan || "starter";
                        if (userPlan === "starter") {
                          if (!receipt || !isSent) return <button className="btn btn-primary btn-xs" onClick={() => handleSendReceipt(c)} disabled={sendingReceiptId === c.id}>{sendingReceiptId === c.id ? "Enviando..." : "Enviar recibo"}</button>;
                          return <Link to="/dashboard/recibos/$receiptId" params={{ receiptId: receipt.id }} className="btn btn-secondary btn-xs">Recibo Enviado</Link>;
                        }
                        if (receipt) return <Link to="/dashboard/recibos/$receiptId" params={{ receiptId: receipt.id }} className="btn btn-secondary btn-xs">Recibo {isSent ? "Enviado" : "Pendente"}</Link>;
                        return <span style={{ fontSize: "0.65rem", color: "var(--fg-light)", fontStyle: "italic" }}>Processando...</span>;
                      })()
                    ) : c.status === "cancelled" || c.status === "canceled" ? (
                      <span className="badge badge-muted">Cancelada</span>
                    ) : (
                      <>
                        <button className="btn btn-secondary btn-xs" onClick={() => handleCobrar(c)} disabled={billingClientId === c.id}>{billingClientId === c.id ? "Enviando..." : "Cobrar"}</button>
                        <button className="btn btn-primary btn-xs" onClick={() => handleMarcarComoPago(c)}>Recebi</button>
                      </>
                    )}
                    <button className="btn btn-ghost btn-xs" onClick={() => startEdit(c)} title="Editar" style={{ padding: "4px 6px" }}>
                      <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button className="btn btn-ghost btn-xs" onClick={() => handleDelete(c)} title="Excluir" style={{ color: "var(--danger-color)", padding: "4px 6px" }}>
                      <svg style={{ width: 14, height: 14 }} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {open && (
        <div className="modal-overlay open" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="modal-card animate-fade-up" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800 }}>Novo cliente e cobrança</h3>
              <button className="modal-close" onClick={() => setOpen(false)}>×</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div className="form-group"><label className="form-label" htmlFor="add-name">Nome</label><input id="add-name" type="text" className="form-input" placeholder="João da Silva" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label" htmlFor="add-phone">Telefone</label><input id="add-phone" type="tel" className="form-input" placeholder="(11) 90000-0000" value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label" htmlFor="add-email">E-mail</label><input id="add-email" type="email" className="form-input" placeholder="cliente@email.com" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div className="form-group"><label className="form-label" htmlFor="add-amount">Valor (R$)</label><input id="add-amount" type="number" step="0.01" className="form-input" placeholder="0.00" value={form.amount} onChange={(e) => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label" htmlFor="add-duedate">Vencimento</label><input id="add-duedate" type="date" className="form-input" value={form.due_date} onChange={(e) => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label" htmlFor="add-status">Status</label>
                <select id="add-status" className="form-input" value={form.status} onChange={(e) => setForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="pending">Pendente</option><option value="sent">Enviado</option><option value="paid">Pago</option><option value="overdue">Atrasado</option><option value="cancelled">Cancelado</option>
                </select>
              </div>
              {hasTagsAccess ? (
                <div className="form-group"><label className="form-label" htmlFor="add-tags">Etiquetas</label><input id="add-tags" type="text" className="form-input" placeholder="VIP, Mensalista (vírgula separado)" value={form.tags} onChange={(e) => setForm(f => ({ ...f, tags: e.target.value }))} /></div>
              ) : (
                <div className="form-group" style={{ opacity: 0.6 }}><label className="form-label">Etiquetas</label><input type="text" className="form-input" disabled placeholder="🔒 Disponível no plano PRO" /></div>
              )}
              {hasRecurringAccess ? (
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="checkbox" id="add-recur" checked={form.isRecurring} onChange={(e) => setForm(f => ({ ...f, isRecurring: e.target.checked }))} style={{ accentColor: "var(--primary-color)", width: 16, height: 16 }} />
                  <label htmlFor="add-recur" style={{ fontSize: "0.85rem", color: "var(--fg-muted)", cursor: "pointer" }}>Cobrança recorrente (gerar todo mês)</label>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: 0.6 }}>
                  <input type="checkbox" disabled style={{ width: 16, height: 16 }} />
                  <span style={{ fontSize: "0.82rem", color: "var(--fg-muted)" }}>🔒 Recorrência (Plano Business)</span>
                </div>
              )}
              {form.isRecurring && (
                <div className="form-group"><label className="form-label" htmlFor="add-day">Dia de vencimento mensal</label><input id="add-day" type="number" min="1" max="31" className="form-input" placeholder="10" value={form.due_day_recurring} onChange={(e) => setForm(f => ({ ...f, due_day_recurring: e.target.value }))} /></div>
              )}
              <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>Cancelar</button>
                <button type="button" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }} onClick={addClient} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingCharge && (
        <div className="modal-overlay open" onClick={(e) => e.target === e.currentTarget && setEditingCharge(null)}>
          <div className="modal-card animate-fade-up" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800 }}>Editar cobrança</h3>
              <button className="modal-close" onClick={() => setEditingCharge(null)}>×</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div className="form-group"><label className="form-label" htmlFor="edit-name">Nome</label><input id="edit-name" type="text" className="form-input" value={editForm.name} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label" htmlFor="edit-phone">Telefone</label><input id="edit-phone" type="tel" className="form-input" value={editForm.phone} onChange={(e) => setEditForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label" htmlFor="edit-email">E-mail</label><input id="edit-email" type="email" className="form-input" value={editForm.email} onChange={(e) => setEditForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div className="form-group"><label className="form-label" htmlFor="edit-amount">Valor</label><input id="edit-amount" type="number" step="0.01" className="form-input" value={editForm.amount} onChange={(e) => setEditForm(f => ({ ...f, amount: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label" htmlFor="edit-duedate">Vencimento</label><input id="edit-duedate" type="date" className="form-input" value={editForm.due_date} onChange={(e) => setEditForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label" htmlFor="edit-status">Status</label>
                <select id="edit-status" className="form-input" value={editForm.status} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="pending">Pendente</option><option value="sent">Enviado</option><option value="paid">Pago</option><option value="overdue">Atrasado</option><option value="cancelled">Cancelado</option>
                </select>
              </div>
              {hasTagsAccess && (
                <div className="form-group"><label className="form-label" htmlFor="edit-tags">Etiquetas</label><input id="edit-tags" type="text" className="form-input" placeholder="VIP, Mensalista..." value={editForm.tags} onChange={(e) => setEditForm(f => ({ ...f, tags: e.target.value }))} /></div>
              )}
              <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingCharge(null)}>Cancelar</button>
                <button type="button" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }} onClick={updateClient} disabled={saving}>{saving ? "Salvando..." : "Salvar Alterações"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}