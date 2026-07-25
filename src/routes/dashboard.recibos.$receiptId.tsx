import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getReceiptDetailsServerFn, resendReceiptServerFn } from "@/lib/receipts";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, CheckCircle2, AlertTriangle, User, Info, Clock, FileText
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/recibos/$receiptId")({
  component: DashboardReceiptDetails,
  head: () => ({ meta: [{ title: "Detalhes do Recibo — Recebify Pay" }] }),
});

function DashboardReceiptDetails() {
  const { receiptId } = Route.useParams();
  const getReceiptDetails = useServerFn(getReceiptDetailsServerFn);
  const resendReceipt = useServerFn(resendReceiptServerFn);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getReceiptDetails({ data: { receiptId } });
      setData(res);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro ao carregar detalhes do recibo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [receiptId]);

  const handleResend = async () => {
    setResending(true);
    toast.loading("Disparando reenvio de recibo pelo WhatsApp...", { id: "resend-rec-detail" });
    try {
      const res = await resendReceipt({ data: { receiptId } });
      if (res.success) {
        toast.success("Recibo reenviado com sucesso!", { id: "resend-rec-detail" });
        load();
      } else {
        toast.error(`Falha no reenvio: ${res.error || "Erro desconhecido"}`, { id: "resend-rec-detail" });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro de rede ao reenviar recibo.", { id: "resend-rec-detail" });
    } finally {
      setResending(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (typeof window !== "undefined") {
      const printUrl = `/recibo/${receiptId}?print=true`;
      const printWindow = window.open(printUrl, "_blank");
      if (printWindow) {
        printWindow.focus();
        toast.success("Comprovante aberto em nova aba. Utilize 'Salvar como PDF' para baixar.");
      } else {
        toast.error("Permita janelas pop-up no seu navegador para baixar o PDF do recibo.");
      }
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[400px] place-items-center">
        <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <span className="h-6 w-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <span>Carregando detalhes do recibo...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 max-w-lg mx-auto text-center space-y-4">
        <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
        <h3 className="text-lg font-bold text-foreground">Não foi possível exibir o recibo</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{error || "Recibo inexistente ou permissão insuficiente."}</p>
        <Button asChild variant="outline">
          <Link to="/dashboard/recibos"><ArrowLeft className="mr-1.5 h-4 w-4" /> Voltar para Recibos</Link>
        </Button>
      </div>
    );
  }

  const { receipt, timeline } = data;
  const client = receipt.users_clients;
  const charge = receipt.charges;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
  };

  const formatDate = (val: string) => {
    if (!val) return "—";
    const date = new Date(val);
    return date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) + " às " + date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  };

  const formatShortDate = (val: string) => {
    if (!val) return "—";
    if (val.includes("-")) {
      const parts = val.split("-");
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return new Date(val).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  };

  return (
    <main className="rp-main">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 style={{ fontSize: "1.45rem", fontWeight: 700 }}>Recibo {receipt.receipt_number}</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>Detalhamento e histórico de transmissão do comprovante.</p>
        </div>
        <div>
          <Link to="/dashboard/recibos" className="btn btn-secondary btn-sm" style={{ fontWeight: 700 }}>
            <ArrowLeft style={{ marginRight: 6, width: 14, height: 14 }} />
            Voltar para Recibos
          </Link>
        </div>
      </div>

      {/* Quick Actions Panel */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--panel-border)", paddingBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="badge badge-success">
            <span className="badge-dot" />Pago
          </span>
          <span style={{ fontSize: "0.78rem", color: "var(--fg-light)" }}>Emitido em: {formatShortDate(receipt.issued_at)}</span>
        </div>
        
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <a href={`/recibo/${receipt.id}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ fontWeight: 700 }}>
            Visualizar Página Pública
          </a>
          <a href={`/recibo/${receipt.id}?print=true`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ fontWeight: 700 }}>
            Baixar / Imprimir
          </a>
          <button onClick={handleResend} disabled={resending} className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
            {resending ? "Reenviando..." : "Reenviar WhatsApp"}
          </button>
        </div>
      </div>

      {/* Grid Content */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 24 }} className="animate-fade-up">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
          {/* Card: Client Info */}
          <div className="card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <h4 style={{ fontSize: "0.9rem", fontWeight: 700, margin: 0, color: "var(--fg-color)", borderBottom: "1px solid var(--panel-border)", paddingBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
              <User style={{ width: 16, height: 16, color: "var(--primary-color)" }} />
              Dados do Cliente
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: "0.82rem" }}>
              <div>
                <span style={{ fontSize: "0.68rem", color: "var(--fg-light)", textTransform: "uppercase", fontWeight: 700, display: "block" }}>Nome</span>
                <strong style={{ color: "var(--fg-color)" }}>{client?.name || "—"}</strong>
              </div>
              <div>
                <span style={{ fontSize: "0.68rem", color: "var(--fg-light)", textTransform: "uppercase", fontWeight: 700, display: "block" }}>Telefone</span>
                <span style={{ color: "var(--fg-color)", fontWeight: 600 }}>{client?.phone || "—"}</span>
              </div>
              {client?.email && (
                <div>
                  <span style={{ fontSize: "0.68rem", color: "var(--fg-light)", textTransform: "uppercase", fontWeight: 700, display: "block" }}>E-mail</span>
                  <span style={{ color: "var(--fg-color)", fontWeight: 600 }}>{client.email}</span>
                </div>
              )}
            </div>
          </div>

          {/* Card: Payment Info */}
          <div className="card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <h4 style={{ fontSize: "0.9rem", fontWeight: 700, margin: 0, color: "var(--fg-color)", borderBottom: "1px solid var(--panel-border)", paddingBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
              <Info style={{ width: 16, height: 16, color: "var(--primary-color)" }} />
              Detalhes do Pagamento
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: "0.82rem" }}>
              <div>
                <span style={{ fontSize: "0.68rem", color: "var(--fg-light)", textTransform: "uppercase", fontWeight: 700, display: "block" }}>Valor Pago</span>
                <strong style={{ color: "var(--success-color)", fontSize: "1.1rem" }}>{formatCurrency(receipt.amount)}</strong>
              </div>
              <div>
                <span style={{ fontSize: "0.68rem", color: "var(--fg-light)", textTransform: "uppercase", fontWeight: 700, display: "block" }}>Descrição</span>
                <strong style={{ color: "var(--fg-color)" }}>{receipt.description || "Serviços Prestados"}</strong>
              </div>
              <div>
                <span style={{ fontSize: "0.68rem", color: "var(--fg-light)", textTransform: "uppercase", fontWeight: 700, display: "block" }}>Forma de Pagamento</span>
                <strong style={{ color: "var(--fg-color)" }}>Pix</strong>
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp Message Preview */}
        <div className="card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
          <h4 style={{ fontSize: "0.9rem", fontWeight: 700, margin: 0, color: "var(--fg-color)", borderBottom: "1px solid var(--panel-border)", paddingBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
            <FileText style={{ width: 16, height: 16, color: "var(--primary-color)" }} />
            Mensagem WhatsApp Enviada
          </h4>
          <div style={{ borderRadius: "var(--radius-md)", backgroundColor: "rgba(229,221,213,0.35)", padding: 16, maxWidth: 450 }}>
            <div style={{ backgroundColor: "white", borderRadius: "16px", borderTopLeftRadius: 0, padding: 16, fontSize: "0.82rem", lineHeight: "1.5", color: "var(--fg-color)", boxShadow: "var(--shadow-sm)", whiteSpace: "pre-line" }}>
              {`Olá, ${client?.name || "Cliente"}! 👋\n\nRecebemos o pagamento da cobrança referente a:\n\n*${receipt.description || "Serviços Prestados"}*\n\nValor:\n*${formatCurrency(receipt.amount)}*\n\nSegue seu recibo:\n[link-do-recibo]\n\nObrigado!`}
            </div>
          </div>
        </div>

        {/* Timeline History */}
        <div className="card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
          <h4 style={{ fontSize: "0.9rem", fontWeight: 700, margin: 0, color: "var(--fg-color)", borderBottom: "1px solid var(--panel-border)", paddingBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
            <Clock style={{ width: 16, height: 16, color: "var(--primary-color)" }} />
            Histórico & Rastreabilidade
          </h4>
          
          <div style={{ display: "flex", flexDirection: "column", gap: 20, position: "relative", paddingLeft: 12 }}>
            {timeline.map((item: any, idx: number) => (
              <div key={idx} style={{ display: "flex", gap: 16, position: "relative" }}>
                {idx !== timeline.length - 1 && (
                  <div style={{ position: "absolute", left: 15, top: 32, bottom: -20, width: 2, backgroundColor: "var(--panel-border)", zIndex: 1 }} />
                )}
                <div style={{ width: 32, height: 32, borderRadius: "50%", backgroundColor: item.type === "success" ? "rgba(16,185,129,0.1)" : "rgba(37,99,235,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 2 }}>
                  <CheckCircle2 style={{ width: 16, height: 16, color: item.type === "success" ? "var(--success-color)" : "var(--primary-color)" }} />
                </div>
                <div style={{ paddingTop: 4 }}>
                  <strong style={{ fontSize: "0.82rem", color: "var(--fg-color)", display: "block" }}>{item.event}</strong>
                  <span style={{ fontSize: "0.72rem", color: "var(--fg-light)", display: "block", marginTop: 2 }}>{formatDate(item.date)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
