import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listReceiptsServerFn, resendReceiptServerFn } from "@/lib/receipts";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import {
  Search, Eye, RefreshCw, Download, Send, AlertTriangle, Calendar, FileText
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useEffectiveUserId } from "@/lib/tenant";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/dashboard/recibos/")({
  component: DashboardRecibosList,
  head: () => ({ meta: [{ title: "Recibos — Recebify Pay" }] }),
});

function DashboardRecibosList() {
  const { user, profile } = useAuth();
  const simulatedUserId = useEffectiveUserId(user?.id);
  const listReceipts = useServerFn(listReceiptsServerFn);
  const resendReceipt = useServerFn(resendReceiptServerFn);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [resendingId, setResendingId] = useState<string | null>(null);

  const { data: receipts = [], isLoading: isLoadingReceipts, refetch: refetchReceipts } = useQuery({
    queryKey: ["receipts", simulatedUserId, filter],
    queryFn: async () => {
      const payload = simulatedUserId && simulatedUserId !== user?.id
        ? { status: filter, simulatedUserId }
        : { status: filter };

      const data = await listReceipts({ data: payload });
      return data || [];
    },
    enabled: !!simulatedUserId,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });

  const loading = isLoadingReceipts;
  const load = async () => {
    await refetchReceipts();
  };

  // Client-side local search filtering
  const filteredList = useMemo(() => {
    return receipts.filter((r) => {
      const clientName = r.users_clients?.name || "";
      const recNumber = r.receipt_number || "";
      const matchesSearch =
        clientName.toLowerCase().includes(search.toLowerCase()) ||
        recNumber.toLowerCase().includes(search.toLowerCase());
      return matchesSearch;
    });
  }, [receipts, search]);

  const handleResend = async (receiptId: string) => {
    setResendingId(receiptId);
    toast.loading("Disparando reenvio de recibo pelo WhatsApp...", { id: "resend-rec" });
    try {
      const res = await resendReceipt({ data: { receiptId } });
      if (res.success) {
        toast.success("Recibo reenviado com sucesso!", { id: "resend-rec" });
        load();
      } else {
        toast.error(`Falha no reenvio: ${res.error || "Erro desconhecido"}`, { id: "resend-rec" });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro de rede ao reenviar recibo.", { id: "resend-rec" });
    } finally {
      setResendingId(null);
    }
  };

  const handleDownloadReceipt = (receiptId: string) => {
    if (typeof window !== "undefined") {
      const w = window.open(`/recibo/${receiptId}?print=true`, "_blank");
      if (w) {
        w.focus();
        toast.success("Comprovante aberto em nova aba. Utilize 'Salvar como PDF' para baixar.");
      } else {
        toast.error("Permita janelas pop-up no seu navegador para baixar o PDF do recibo.");
      }
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
  };

  const formatDate = (val: string) => {
    if (!val) return "—";
    return new Date(val).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  };

  return (
    <main className="rp-main">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 700 }}>Recibos Emitidos</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>
            {loading ? "Carregando comprovantes…" : `${filteredList.length} ${filteredList.length === 1 ? "recibo emitido" : "recibos emitidos"}`}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="input-container">
          <svg className="input-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ width: 16, height: 16 }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente ou número de recibo..."
            className="form-input has-icon"
          />
        </div>
        <div className="filter-tabs">
          {([
            ["all", "Todos"],
            ["sent", "Enviados"],
            ["pending", "Pendentes"],
            ["failed", "Falhas"],
          ] as const).map(([k, l]) => (
            <button
              key={k}
              className={`filter-tab${filter === k ? " active" : ""}`}
              onClick={() => setFilter(k)}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="table-wrapper animate-fade-up">
        <table className="data-table">
          <thead>
            <tr>
              <th>Número</th>
              <th>Cliente</th>
              <th>Valor</th>
              <th>Status</th>
              <th>Data de Emissão</th>
              <th style={{ textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filteredList.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "var(--fg-muted)", padding: "32px 16px" }}>
                  {loading ? "Carregando comprovantes…" : "Nenhum recibo emitido encontrado."}
                </td>
              </tr>
            ) : (
              filteredList.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontSize: "0.72rem", fontWeight: 700, fontFamily: "monospace", letterSpacing: "0.05em", color: "var(--fg-color)" }}>
                    {r.receipt_number}
                  </td>
                  <td>
                    <strong style={{ color: "var(--fg-color)" }}>{r.users_clients?.name ?? "—"}</strong>
                    {r.users_clients?.phone && (
                      <span style={{ fontSize: "0.72rem", color: "var(--fg-muted)", display: "block", marginTop: 2 }}>
                        {r.users_clients.phone}
                      </span>
                    )}
                  </td>
                  <td>
                    <strong>{formatCurrency(r.amount)}</strong>
                  </td>
                  <td>
                    {r.status === "sent" && <span className="badge badge-success"><span className="badge-dot" />Enviado</span>}
                    {r.status === "pending" && <span className="badge badge-warning"><span className="badge-dot" />Pendente</span>}
                    {r.status === "failed" && <span className="badge badge-danger"><span className="badge-dot" />Falhou</span>}
                    {r.status === "draft" && <span className="badge badge-muted"><span className="badge-dot" />Rascunho</span>}
                  </td>
                  <td style={{ color: "var(--fg-muted)" }}>
                    {formatDate(r.issued_at)}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end", alignItems: "center" }}>
                      <Link to="/dashboard/recibos/$receiptId" params={{ receiptId: r.id }} className="btn btn-secondary btn-xs" style={{ padding: "6px 8px" }}>
                        Visualizar
                      </Link>
                      <button
                        onClick={() => handleResend(r.id)}
                        disabled={resendingId === r.id}
                        className="btn btn-primary btn-xs"
                        style={{ padding: "6px 8px" }}
                      >
                        Reenviar
                      </button>
                      <a
                        href={`/recibo/${r.id}?print=true`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-xs"
                        style={{ padding: "6px 8px" }}
                      >
                        Baixar
                      </a>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

