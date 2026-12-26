import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffectiveUserId } from "@/lib/tenant";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { sendWhatsAppServerFn } from "@/lib/whatsapp";
import { canAccessFeatureClient } from "@/lib/gating";
import { confirmPaymentServerFn } from "@/lib/receipts";
import { generatePixServerFn } from "@/lib/mercadopago";
import { useQuery } from "@tanstack/react-query";
import { exportChargesServerFn } from "@/lib/company";
import { upsertRecurringByClientServerFn } from "@/lib/recurring";
import { formatDate, formatCurrency } from "@/lib/utils";
import { 
  CheckCircle2, AlertTriangle, Search, Trash2, Edit, Copy, Send, Eye, RefreshCw, X, ArrowLeft 
} from "lucide-react";

export const Route = createFileRoute("/dashboard/cobrancas")({
  component: CobrancasPage,
  head: () => ({ meta: [{ title: "Cobranças — Recebify Pay" }] }),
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

type UserClient = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
};

function CobrancasPage() {
  const { user, profile } = useAuth();
  const userId = useEffectiveUserId(user?.id);
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "sent" | "paid" | "overdue" | "cancelled">("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const sendWhatsApp = useServerFn(sendWhatsAppServerFn);
  const confirmPayment = useServerFn(confirmPaymentServerFn);
  const generatePix = useServerFn(generatePixServerFn);
  const exportChargesSrv = useServerFn(exportChargesServerFn);
  const upsertRecurringSrv = useServerFn(upsertRecurringByClientServerFn);
  
  // Modals state
  const [newChargeModalOpen, setNewChargeModalOpen] = useState(false);
  const [editChargeModalOpen, setEditChargeModalOpen] = useState(false);

  // Form states
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [isNewClient, setIsNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  
  const [chargeAmount, setChargeAmount] = useState("");
  const [chargeDueDate, setChargeDueDate] = useState("");
  const [chargeStatus, setChargeStatus] = useState("pending");
  const [isRecurring, setIsRecurring] = useState(false);
  const [dueDayRecurring, setDueDayRecurring] = useState("10");

  const [editingCharge, setEditingCharge] = useState<ChargeWithClient | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editStatus, setEditStatus] = useState("pending");

  const hasRecurringAccess = canAccessFeatureClient(profile, "recurring_billing");

  // Fetch charges with client data
  const { data: rawCharges = [], isLoading: isLoadingCharges, refetch: refetchCharges } = useQuery({
    queryKey: ["charges-list", userId],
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

  // Fetch clients for selection
  const { data: rawClients = [], refetch: refetchClients } = useQuery({
    queryKey: ["clients-selection", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("users_clients")
        .select("id, name, phone, email")
        .eq("user_id", userId)
        .order("name", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });

  const clients = (rawClients as any[]) ?? [];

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

  const load = async () => {
    await Promise.all([refetchCharges(), refetchClients()]);
  };

  const list = useMemo(() => {
    return charges.filter((c: any) => {
      if (filter !== "all" && c.status !== filter) return false;
      const clientName = c.users_clients?.name || "";
      if (search.trim() && !clientName.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [charges, search, filter]);

  // Counts for tabs
  const countAll = charges.length;
  const countPaid = charges.filter((c: any) => c.status === "paid").length;
  const countPending = charges.filter((c: any) => c.status === "pending" || c.status === "sent").length;
  const countOverdue = charges.filter((c: any) => c.status === "overdue").length;

  const handleCreateCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    let clientId = selectedClientId;
    setSaving(true);
    toast.loading("Criando cobrança...", { id: "create-charge" });

    try {
      // 1. Create client if "new client" option selected
      if (isNewClient) {
        const nameTrimmed = newClientName.trim();
        const phoneTrimmed = newClientPhone.trim();
        const emailTrimmed = newClientEmail.trim();

        if (!nameTrimmed) throw new Error("Informe o nome do cliente.");
        if (!phoneTrimmed) throw new Error("Informe o WhatsApp do cliente.");

        // Check if phone or email already exists to link
        const { data: existing } = await supabase
          .from("users_clients")
          .select("id")
          .eq("user_id", userId)
          .eq("phone", phoneTrimmed)
          .maybeSingle();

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
        }
      }

      if (!clientId) throw new Error("Por favor, selecione ou crie um cliente.");
      if (!chargeAmount || isNaN(Number(chargeAmount))) throw new Error("Informe um valor válido.");
      if (!chargeDueDate) throw new Error("Informe a data de vencimento.");

      // 2. Create the charge
      const isPaidStatus = chargeStatus === "paid";
      const { data: newCharge, error: chargeErr } = await supabase
        .from("charges")
        .insert({
          user_id: userId,
          client_id: clientId,
          amount: Number(chargeAmount),
          status: chargeStatus,
          due_date: chargeDueDate,
          paid_at: isPaidStatus ? new Date().toISOString() : null,
        })
        .select("id")
        .single();

      if (chargeErr) throw chargeErr;

      // Gera o Pix se o Mercado Pago estiver conectado (se falhar, tenta de novo no envio)
      if (!isPaidStatus && newCharge) {
        await generatePix({ data: { chargeId: newCharge.id } }).catch(() =>
          toast.warning("Cobrança criada, mas o Pix não foi gerado. Tentaremos de novo no envio.")
        );
      }

      // Trigger automatic receipt logic if payment is already paid
      if (isPaidStatus && newCharge) {
        await confirmPayment({ data: { chargeId: newCharge.id } }).catch((err) =>
          console.error("Auto-receipt creation error:", err)
        );
      }

      // 3. Save recurring template (Business Gated) — via server function with plan validation
      if (hasRecurringAccess && isRecurring && clientId) {
        await upsertRecurringSrv({
          data: {
            clientId,
            amount: Number(chargeAmount),
            dueDay: Number(dueDayRecurring || 10),
          },
        });
      }

      // Facebook pixel tracking
      import("@/lib/pixel").then(({ trackInvoiceCreated, trackPixGenerated }) => {
        trackInvoiceCreated({
          value: Number(chargeAmount),
          currency: "BRL",
          is_first_invoice: charges.length === 0,
          timestamp: Date.now(),
        });
        trackPixGenerated({
          value: Number(chargeAmount),
          currency: "BRL",
          timestamp: Date.now(),
        });
      }).catch(err => console.error("Tracking error:", err));

      toast.success("Cobrança criada com sucesso!", { id: "create-charge" });
      setNewChargeModalOpen(false);
      
      // Reset form
      setSelectedClientId("");
      setIsNewClient(false);
      setNewClientName("");
      setNewClientPhone("");
      setNewClientEmail("");
      setChargeAmount("");
      setChargeDueDate("");
      setChargeStatus("pending");
      setIsRecurring(false);
      setDueDayRecurring("10");

      load();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao criar cobrança.", { id: "create-charge" });
    } finally {
      setSaving(false);
    }
  };

  const handleEditCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCharge || !userId) return;

    if (!editAmount || isNaN(Number(editAmount))) return toast.error("Informe um valor válido.");
    if (!editDueDate) return toast.error("Informe a data de vencimento.");

    setSaving(true);
    toast.loading("Salvando alterações...", { id: "edit-charge" });

    try {
      const isPaidStatus = editStatus === "paid";
      const { error: chargeErr } = await supabase
        .from("charges")
        .update({
          amount: Number(editAmount),
          due_date: editDueDate,
          status: editStatus,
          paid_at: isPaidStatus ? (editingCharge.paid_at || new Date().toISOString()) : null,
        })
        .eq("id", editingCharge.id);

      if (chargeErr) throw chargeErr;

      // Trigger auto receipt if transitioned to paid
      if (isPaidStatus && editingCharge.status !== "paid") {
        await confirmPayment({ data: { chargeId: editingCharge.id } }).catch((err) =>
          console.error("Auto-receipt creation error:", err)
        );
      }

      toast.success("Cobrança atualizada com sucesso!", { id: "edit-charge" });
      setEditChargeModalOpen(false);
      setEditingCharge(null);
      load();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao atualizar cobrança.", { id: "edit-charge" });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPayment = async (chargeId: string) => {
    toast.loading("Registrando pagamento...", { id: "confirm-payment" });
    try {
      const res = await confirmPayment({ data: { chargeId } }) as any;
      if (!res.success) throw new Error(res.error || "Erro ao registrar pagamento.");
      toast.success("Pagamento registrado e recibo enviado com sucesso!", { id: "confirm-payment" });
      load();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao registrar pagamento.", { id: "confirm-payment" });
    }
  };

  const handleDeleteCharge = async (chargeId: string) => {
    if (!confirm("Tem certeza que deseja excluir esta cobrança?")) return;
    toast.loading("Excluindo cobrança...", { id: "delete-charge" });
    try {
      const { error } = await supabase
        .from("charges")
        .delete()
        .eq("id", chargeId);
      if (error) throw error;
      toast.success("Cobrança excluída com sucesso!", { id: "delete-charge" });
      load();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao excluir cobrança.", { id: "delete-charge" });
    }
  };

  const handleCopyPix = (pixCode: string | null) => {
    if (!pixCode) {
      toast.error("Esta cobrança ainda não possui um Pix copia e cola.");
      return;
    }
    navigator.clipboard.writeText(pixCode);
    toast.success("Código Pix copia e cola copiado!");
  };

  const handleSendWhatsApp = async (chargeId: string) => {
    toast.loading("Enviando cobrança por WhatsApp...", { id: "send-whatsapp" });
    try {
      const res = await sendWhatsApp({ data: { chargeId } }) as any;
      if (!res.success) {
        if (res.error?.includes("não conectado")) {
          toast.error("Seu WhatsApp ainda não está conectado. Acesse as Configurações para conectar seu dispositivo.", {
            id: "send-whatsapp",
            action: {
              label: "Configurações",
              onClick: () => navigate({ to: "/dashboard/configuracoes" }),
            },
            duration: 7000,
          });
          return;
        }
        throw new Error(res.error || "Erro ao enviar cobrança por WhatsApp.");
      }
      toast.success("Cobrança enviada com sucesso!", { id: "send-whatsapp" });
      load();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao enviar cobrança por WhatsApp.", { id: "send-whatsapp" });
    }
  };

  const openEditModal = (charge: ChargeWithClient) => {
    setEditingCharge(charge);
    setEditAmount(String(charge.amount));
    setEditDueDate(charge.due_date);
    setEditStatus(charge.status);
    setEditChargeModalOpen(true);
  };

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
      {/* Top Header */}
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 700 }}>Suas Cobranças</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>
            Emita faturas Pix e monitore o status de envio e liquidação.
          </p>
        </div>
        
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <button 
            className="btn btn-secondary btn-sm" 
            onClick={async () => {
              // SECURITY FIX: Export now goes through server function that validates plan
              toast.loading("Exportando dados...", { id: "export-csv" });
              try {
                const data = await exportChargesSrv({});
                if (!data || data.length === 0) {
                  toast.error("Nenhuma cobrança para exportar.", { id: "export-csv" });
                  return;
                }
                const headers = ["ID", "Cliente", "Telefone", "E-mail", "Valor", "Vencimento", "Status", "Pago em"];
                const rows = data.map((c: any) => [
                  c.id,
                  c.users_clients?.name ?? "",
                  c.users_clients?.phone ?? "",
                  c.users_clients?.email ?? "",
                  c.amount,
                  c.due_date ?? "",
                  c.status,
                  c.paid_at ?? "",
                ]);
                const csvContent = "sep=;\n" + [headers, ...rows]
                  .map((row: any[]) => row.map((val: any) => `"${String(val ?? "").replace(/"/g, '""')}"`).join(";"))
                  .join("\n");
                const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.setAttribute("download", `cobrancas_export_${new Date().toISOString().split("T")[0]}.csv`);
                document.body.appendChild(link);
                link.click();
                setTimeout(() => {
                  document.body.removeChild(link);
                  URL.revokeObjectURL(url);
                }, 100);
                toast.success("CSV exportado com sucesso!", { id: "export-csv" });
              } catch (err: any) {
                toast.error(err.message || "Acesso negado: Exportação disponível para planos Pro e Business.", { id: "export-csv" });
              }
            }} 
            title="Exportar CSV" 
            style={{ padding: "8px 10px", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
          <button 
            className="btn btn-primary btn-sm" 
            onClick={() => setNewChargeModalOpen(true)}
            style={{ fontWeight: 700 }}
          >
            + Nova Cobrança
          </button>
        </div>
      </div>

      {/* Filter and Search Panel */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="input-container">
          <Search className="input-icon" style={{ width: 16, height: 16 }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente..."
            className="form-input has-icon"
          />
        </div>
        <div className="filter-tabs">
          <button className={`filter-tab ${filter === "all" ? "active" : ""}`} onClick={() => setFilter("all")}>
            Todas ({countAll})
          </button>
          <button className={`filter-tab ${filter === "paid" ? "active" : ""}`} onClick={() => setFilter("paid")}>
            Pagas ({countPaid})
          </button>
          <button className={`filter-tab ${filter === "pending" ? "active" : ""}`} onClick={() => setFilter("pending")}>
            Pendentes ({countPending})
          </button>
          <button className={`filter-tab ${filter === "overdue" ? "active" : ""}`} onClick={() => setFilter("overdue")}>
            Atrasadas ({countOverdue})
          </button>
        </div>
      </div>

      {/* Table Listing */}
      <div className="table-wrapper animate-fade-up">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID/Ref</th>
              <th>Cliente</th>
              <th>Valor</th>
              <th>Vencimento</th>
              <th>Canal</th>
              <th>Status</th>
              <th style={{ textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {isLoadingCharges ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", color: "var(--fg-muted)", padding: "32px 16px" }}>
                  Carregando cobranças...
                </td>
              </tr>
            ) : list.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", color: "var(--fg-muted)", padding: "32px 16px" }}>
                  Nenhuma cobrança encontrada.
                </td>
              </tr>
            ) : (
              list.map((c: any) => (
                <tr key={c.id}>
                  <td style={{ fontSize: "0.72rem", fontWeight: 700, fontFamily: "monospace", letterSpacing: "0.05em", color: "var(--fg-color)" }}>
                    #{c.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td>
                    <strong style={{ color: "var(--fg-color)" }}>{c.users_clients?.name ?? "—"}</strong>
                    {c.users_clients?.phone && (
                      <span style={{ fontSize: "0.72rem", color: "var(--fg-muted)", display: "block", marginTop: 2 }}>
                        {c.users_clients.phone}
                      </span>
                    )}
                  </td>
                  <td>
                    <strong>{formatCurrency(c.amount)}</strong>
                  </td>
                  <td style={{ color: "var(--fg-muted)" }}>
                    {formatDate(c.due_date)}
                  </td>
                  <td style={{ color: "var(--fg-muted)" }}>
                    WhatsApp
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end", alignItems: "center" }}>
                      <button 
                        onClick={() => handleCopyPix(c.pix_copy_paste)}
                        className="btn btn-secondary btn-xs"
                        style={{ padding: "6px 8px" }}
                        title="Copiar Código Pix copia e cola"
                      >
                        Copiar Pix
                      </button>
                      <button 
                        onClick={() => handleSendWhatsApp(c.id)}
                        className="btn btn-secondary btn-xs"
                        style={{ padding: "6px 8px" }}
                        title="Disparar por WhatsApp"
                      >
                        Cobrar
                      </button>
                      {c.status !== "paid" && (
                        <button 
                          onClick={() => handleConfirmPayment(c.id)}
                          className="btn btn-primary btn-xs"
                          style={{ padding: "6px 8px" }}
                        >
                          Recebi
                        </button>
                      )}
                      <button 
                        onClick={() => openEditModal(c)}
                        className="btn btn-secondary btn-xs"
                        style={{ padding: "6px 6px" }}
                        title="Editar"
                      >
                        <Edit style={{ width: 12, height: 12 }} />
                      </button>
                      <button 
                        onClick={() => handleDeleteCharge(c.id)}
                        className="btn btn-secondary btn-xs"
                        style={{ padding: "6px 6px", color: "var(--danger-color)" }}
                        title="Excluir"
                      >
                        <Trash2 style={{ width: 12, height: 12 }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* New Charge Modal */}
      {newChargeModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(28,25,23,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="card animate-fade-up" style={{ maxWidth: 460, width: "100%", padding: 32, background: "white", borderRadius: "var(--radius-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800 }}>Nova Cobrança</h3>
              <button 
                onClick={() => setNewChargeModalOpen(false)}
                style={{ background: "transparent", border: 0, color: "var(--fg-light)", cursor: "pointer", fontSize: "1.5rem" }}
              >
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <form onSubmit={handleCreateCharge} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="sel-client">Cliente</label>
                <select 
                  id="sel-client" 
                  className="form-input" 
                  style={{ backgroundColor: "white" }} 
                  value={isNewClient ? "NEW" : selectedClientId}
                  onChange={(e) => {
                    if (e.target.value === "NEW") {
                      setIsNewClient(true);
                      setSelectedClientId("");
                    } else {
                      setIsNewClient(false);
                      setSelectedClientId(e.target.value);
                    }
                  }}
                  required
                >
                  <option value="">Selecione um cliente...</option>
                  {clients.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  <option value="NEW" style={{ fontWeight: "bold", color: "var(--primary-color)" }}>+ Cadastrar novo cliente...</option>
                </select>
              </div>

              {isNewClient && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 12, background: "var(--bg-color)", borderRadius: "var(--radius-md)", border: "1px solid var(--panel-border)" }}>
                  <div className="form-group">
                    <label className="form-label">Nome do Cliente</label>
                    <input 
                      type="text" 
                      placeholder="Ex: João da Silva" 
                      className="form-input" 
                      value={newClientName} 
                      onChange={(e) => setNewClientName(e.target.value)} 
                      required={isNewClient}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">WhatsApp (DDD + Número)</label>
                    <input 
                      type="text" 
                      placeholder="Ex: 11999999999" 
                      className="form-input" 
                      value={newClientPhone} 
                      onChange={(e) => setNewClientPhone(e.target.value)} 
                      required={isNewClient}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">E-mail (Opcional)</label>
                    <input 
                      type="email" 
                      placeholder="Ex: cliente@email.com" 
                      className="form-input" 
                      value={newClientEmail} 
                      onChange={(e) => setNewClientEmail(e.target.value)} 
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Valor (R$)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  placeholder="0.00" 
                  className="form-input" 
                  value={chargeAmount} 
                  onChange={(e) => setChargeAmount(e.target.value)} 
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Data de Vencimento</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={chargeDueDate} 
                  onChange={(e) => setChargeDueDate(e.target.value)} 
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Status Inicial</label>
                <select 
                  className="form-input" 
                  style={{ backgroundColor: "white" }} 
                  value={chargeStatus} 
                  onChange={(e) => setChargeStatus(e.target.value)}
                >
                  <option value="pending">Pendente (WhatsApp não enviado)</option>
                  <option value="sent">Enviado (WhatsApp enviado)</option>
                  <option value="paid">Pago (Líquido)</option>
                </select>
              </div>

              {hasRecurringAccess && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: "8px 0" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", fontWeight: 600, color: "var(--fg-color)", cursor: "pointer" }}>
                    <input 
                      type="checkbox" 
                      checked={isRecurring} 
                      onChange={(e) => setIsRecurring(e.target.checked)} 
                      style={{ width: 16, height: 16, accentColor: "var(--primary-color)" }}
                    />
                    Esta é uma cobrança recorrente (mensal)
                  </label>
                  {isRecurring && (
                    <div className="form-group">
                      <label className="form-label">Dia de Vencimento Mensal</label>
                      <input 
                        type="number" 
                        min="1" 
                        max="28" 
                        className="form-input" 
                        value={dueDayRecurring} 
                        onChange={(e) => setDueDayRecurring(e.target.value)} 
                        required={isRecurring}
                      />
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm" 
                  onClick={() => setNewChargeModalOpen(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary btn-sm" 
                  style={{ fontWeight: 700 }}
                  disabled={saving}
                >
                  {saving ? "Salvando..." : "Emitir Cobrança"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Charge Modal */}
      {editChargeModalOpen && editingCharge && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(28,25,23,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
          <div className="card animate-fade-up" style={{ maxWidth: 440, width: "100%", padding: 32, background: "white", borderRadius: "var(--radius-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800 }}>Editar Cobrança</h3>
              <button 
                onClick={() => {
                  setEditChargeModalOpen(false);
                  setEditingCharge(null);
                }}
                style={{ background: "transparent", border: 0, color: "var(--fg-light)", cursor: "pointer", fontSize: "1.5rem" }}
              >
                <X style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <form onSubmit={handleEditCharge} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Cliente</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={editingCharge.users_clients?.name ?? ""} 
                  disabled 
                  style={{ backgroundColor: "var(--bg-color)", cursor: "not-allowed" }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Valor (R$)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-input" 
                  value={editAmount} 
                  onChange={(e) => setEditAmount(e.target.value)} 
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Data de Vencimento</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={editDueDate} 
                  onChange={(e) => setEditDueDate(e.target.value)} 
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select 
                  className="form-input" 
                  style={{ backgroundColor: "white" }} 
                  value={editStatus} 
                  onChange={(e) => setEditStatus(e.target.value)}
                >
                  <option value="pending">Pendente (WhatsApp não enviado)</option>
                  <option value="sent">Enviado (WhatsApp enviado)</option>
                  <option value="paid">Pago (Líquido)</option>
                  <option value="cancelled">Cancelado</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm" 
                  onClick={() => {
                    setEditChargeModalOpen(false);
                    setEditingCharge(null);
                  }}
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary btn-sm" 
                  style={{ fontWeight: 700 }}
                  disabled={saving}
                >
                  {saving ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
