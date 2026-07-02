import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getReceiptDetailsServerFn, resendReceiptServerFn } from "@/lib/receipts";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, Send, Download, ExternalLink, Calendar,
  CheckCircle2, AlertTriangle, Phone, Mail, User, Info, Clock, FileText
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

  const handleDownloadPlaceholder = () => {
    // Open public receipt link in print mode
    if (typeof window !== "undefined") {
      const printUrl = `/recibo/${receiptId}`;
      const printWindow = window.open(printUrl, "_blank");
      if (printWindow) {
        printWindow.focus();
        toast.success("Comprovante aberto. Use CTRL+P no navegador para Salvar como PDF.");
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
    <>
      <DashboardHeader
        title={`Recibo ${receipt.receipt_number}`}
        subtitle="Detalhamento e histórico de transmissão."
        action={
          <Button asChild size="sm" variant="outline" className="border-border hover:bg-secondary/40 font-medium">
            <Link to="/dashboard/recibos">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Voltar
            </Link>
          </Button>
        }
      />

      <div className="p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Quick actions panel */}
        <div className="flex flex-wrap gap-3 items-center justify-between border-b pb-4 mb-4">
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0 font-medium inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Pago
            </Badge>
            <span className="text-xs text-muted-foreground">Emitido em: {formatShortDate(receipt.issued_at)}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-primary/40 text-primary hover:bg-primary/10 transition-all font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <a href={`/recibo/${receipt.id}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                Ver Página Pública
              </a>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownloadPlaceholder}
              className="border-border text-foreground hover:bg-accent font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar / Imprimir
            </Button>
            <Button
              size="sm"
              onClick={handleResend}
              disabled={resending}
              className="gradient-primary text-primary-foreground font-bold shadow-soft inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {resending ? "Reenviando..." : "Reenviar WhatsApp"}
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-12 items-start">
          
          {/* Main Info Blocks */}
          <div className="md:col-span-8 space-y-6">
            
            {/* Recipient Details & Payment Details */}
            <div className="grid gap-6 sm:grid-cols-2">
              <Card className="p-5 space-y-4">
                <h4 className="text-sm font-bold text-foreground border-b pb-2 flex items-center gap-1.5">
                  <User className="h-4.5 w-4.5 text-primary" />
                  Dados do Cliente
                </h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Nome</p>
                    <p className="font-semibold text-foreground mt-0.5">{client?.name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Telefone</p>
                    <p className="font-semibold text-foreground mt-0.5">{client?.phone || "—"}</p>
                  </div>
                  {client?.email && (
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">E-mail</p>
                      <p className="font-semibold text-foreground mt-0.5">{client.email}</p>
                    </div>
                  )}
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <h4 className="text-sm font-bold text-foreground border-b pb-2 flex items-center gap-1.5">
                  <Info className="h-4.5 w-4.5 text-primary" />
                  Detalhes do Pagamento
                </h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Valor Pago</p>
                    <p className="font-bold text-emerald-600 mt-0.5 text-base">{formatCurrency(receipt.amount)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Descrição</p>
                    <p className="font-semibold text-foreground mt-0.5">{receipt.description || "Serviços Prestados"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Forma de Pagamento</p>
                    <p className="font-semibold text-foreground mt-0.5">Pix</p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Receipt Summary Template view */}
            <Card className="p-6 space-y-3">
              <h4 className="text-sm font-bold text-foreground flex items-center gap-2 border-b pb-3 mb-2">
                <FileText className="h-4.5 w-4.5 text-primary" />
                Mensagem WhatsApp Enviada
              </h4>
              <div className="rounded-xl bg-[#e5ddd5]/45 dark:bg-[#0b141a]/45 p-4 border max-w-md">
                <div className="bg-white dark:bg-[#202c33] rounded-2xl rounded-tl-none p-3.5 text-xs sm:text-sm leading-relaxed text-foreground shadow-soft whitespace-pre-line">
                  {`Olá, ${client?.name || "Cliente"}! 👋\n\nRecebemos o pagamento da cobrança referente a:\n\n*${receipt.description || "Serviços Prestados"}*\n\nValor:\n*${formatCurrency(receipt.amount)}*\n\nSegue seu recibo:\n[link-do-recibo]\n\nObrigado!`}
                </div>
              </div>
            </Card>

          </div>

          {/* Timeline History */}
          <div className="md:col-span-4">
            <Card className="p-5 space-y-4">
              <h4 className="text-sm font-bold text-foreground border-b pb-2 flex items-center gap-1.5">
                <Clock className="h-4.5 w-4.5 text-primary" />
                Histórico & Rastreabilidade
              </h4>
              
              <div className="flow-root mt-2">
                <ul className="-mb-8">
                  {timeline.map((item: any, itemIdx: number) => (
                    <li key={itemIdx}>
                      <div className="relative pb-8">
                        {itemIdx !== timeline.length - 1 ? (
                          <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-border" aria-hidden="true" />
                        ) : null}
                        <div className="relative flex space-x-3">
                          <div>
                            <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-card ${
                              item.type === "success" ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-600" :
                              item.type === "sent" ? "bg-blue-100 dark:bg-blue-950 text-blue-600" :
                              item.type === "failed" ? "bg-red-100 dark:bg-red-950 text-red-600" :
                              item.type === "info" ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-600" :
                              "bg-primary/10 text-primary"
                            }`}>
                              <CheckCircle2 className="h-4 w-4" />
                            </span>
                          </div>
                          <div className="flex-1 min-w-0 pt-1.5">
                            <p className="text-xs font-semibold text-foreground">{item.event}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{formatDate(item.date)}</p>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>

        </div>
      </div>
    </>
  );
}
