import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import { getPublicReceiptServerFn } from "@/lib/receipts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2, Printer, AlertTriangle, ArrowLeft,
  Building, Calendar, CreditCard, Phone, User, FileText
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { formatDate, formatDateTime, formatCurrency } from "@/lib/utils";

export const Route = createFileRoute("/recibo/$receiptId")({
  component: PublicReceiptPage,
  head: () => ({ meta: [{ title: "Comprovante de Pagamento — Recebify Pay" }] }),
});

function PublicReceiptPage() {
  const { receiptId } = Route.useParams();
  const getReceipt = useServerFn(getPublicReceiptServerFn);
  const { user } = useAuth();

  const [receiptData, setReceiptData] = useState<any>(null);
  const [emitterName, setEmitterName] = useState<string>("");
  const [customSettings, setCustomSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await getReceipt({ data: { receiptId } });
        setReceiptData(res.receipt);
        setEmitterName(res.emitterName);
        setCustomSettings(res.customSettings);
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Não foi possível carregar o recibo.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [receiptId]);

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-zinc-50 dark:bg-zinc-950 p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground font-medium animate-pulse">Carregando comprovante de pagamento...</p>
        </div>
      </div>
    );
  }

  if (error || !receiptData) {
    return (
      <div className="grid min-h-screen place-items-center bg-zinc-50 dark:bg-zinc-950 p-4">
        <Card className="w-full max-w-md p-6 text-center border-destructive/20 shadow-elegant">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-foreground">Comprovante indisponível</h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {error || "Este link de recibo é inválido ou foi removido pelo emissor."}
          </p>
          <Button asChild className="mt-6 gradient-primary text-white font-bold w-full">
            <Link to={user ? "/dashboard/recibos" : "/"}>Voltar ao início</Link>
          </Button>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-zinc-50 dark:bg-zinc-950 p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground font-medium animate-pulse">Carregando comprovante de pagamento...</p>
        </div>
      </div>
    );
  }

  if (error || !receiptData) {
    return (
      <div className="grid min-h-screen place-items-center bg-zinc-50 dark:bg-zinc-950 p-4">
        <Card className="w-full max-w-md p-6 text-center border-destructive/20 shadow-elegant">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-foreground">Comprovante indisponível</h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            {error || "Este link de recibo é inválido ou foi removido pelo emissor."}
          </p>
          <Button asChild className="mt-6 gradient-primary text-white font-bold w-full">
            <Link to={user ? "/dashboard/recibos" : "/"}>Voltar ao início</Link>
          </Button>
        </Card>
      </div>
    );
  }

  // Color variables fallback
  const primaryColor = customSettings?.primary_color || "#10b981";
  const titleColor = customSettings?.title_color || "#111827";
  const accentColor = customSettings?.accent_color || "#3b82f6";

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-foreground py-10 px-4 print:p-0 print:bg-white print:dark:bg-white">
      {/* Action Header - hidden when printing */}
      <div className="mx-auto max-w-xl mb-6 flex justify-between items-center print:hidden">
        <Link
          to={user ? "/dashboard/recibos" : "/"}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar
        </Link>
        <Button
          size="sm"
          onClick={handlePrint}
          className="border-primary/40 text-primary hover:bg-primary/10 transition-all font-medium inline-flex items-center gap-1.5 cursor-pointer"
          variant="outline"
        >
          <Printer className="h-3.5 w-3.5" />
          Imprimir / PDF
        </Button>
      </div>

      {/* Main Receipt Container */}
      <Card className="mx-auto max-w-xl border-border bg-card p-6 md:p-8 shadow-elegant print:shadow-none print:border-0 relative overflow-hidden print:w-full print:max-w-none">
        
        {/* Decorative Top Bar for Web view - hidden when printing */}
        <div className="absolute top-0 left-0 right-0 h-1.5 print:hidden" style={{ backgroundColor: primaryColor }} />

        {/* Emitter Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-6 mb-6">
          <div className="flex items-center gap-2">
            {customSettings?.logo_url ? (
              <img src={customSettings.logo_url} alt="Logo" className="h-8 max-w-[150px] object-contain" />
            ) : (
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg gradient-primary flex items-center justify-center font-bold text-xs text-white">RP</div>
                <span className="font-display font-bold text-sm tracking-tight">Recebify<span className="text-primary">Pay</span></span>
              </div>
            )}
          </div>
          <div className="text-right sm:text-right w-full sm:w-auto">
            <Badge className="border-0 font-medium inline-flex items-center gap-1" style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}>
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: primaryColor }} />
              PAGO
            </Badge>
            <p className="text-[10px] text-muted-foreground mt-1 tracking-wider font-semibold uppercase">{receiptData.receipt_number}</p>
          </div>
        </div>

        {/* Emitter / Emitter Title */}
        <div className="text-center py-4 flex flex-col items-center">
          <div className="h-14 w-14 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: `${primaryColor}10`, color: primaryColor }}>
            <CheckCircle2 className="h-8 w-8" style={{ color: primaryColor }} />
          </div>
          <h2 className="text-lg font-extrabold font-display leading-tight" style={{ color: titleColor }}>{emitterName}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Recibo de Pagamento Confirmado</p>
          <h3 className="text-3xl font-black font-display mt-4 tracking-tight" style={{ color: primaryColor }}>
            {formatCurrency(receiptData.amount)}
          </h3>
        </div>

        {/* Divider */}
        <hr className="my-6 border-t border-border border-dashed" />

        {/* Receipt Details Grid */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider" style={{ color: accentColor }}>Detalhamento</h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-muted/30 p-4 rounded-xl">
            
            <div className="flex gap-2.5 items-start">
              <User className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Cliente</p>
                <p className="text-sm font-semibold truncate">{receiptData.users_clients?.name || "—"}</p>
              </div>
            </div>

            <div className="flex gap-2.5 items-start">
              <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Telefone</p>
                <p className="text-sm font-semibold truncate">{receiptData.users_clients?.phone || "—"}</p>
              </div>
            </div>

            <div className="flex gap-2.5 items-start">
              <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Data de Emissão</p>
                <p className="text-sm font-semibold">
                  {formatDateTime(receiptData.issued_at)}
                </p>
              </div>
            </div>

            <div className="flex gap-2.5 items-start">
              <CreditCard className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Forma de Pagamento</p>
                <p className="text-sm font-semibold">Pix</p>
              </div>
            </div>

          </div>

          <div className="bg-muted/30 p-4 rounded-xl flex gap-2.5 items-start">
            <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Descrição do Serviço</p>
              <p className="text-sm font-medium mt-0.5 leading-relaxed">
                {receiptData.description || "Serviços Prestados"}
              </p>
            </div>
          </div>

          {/* Business custom emitter details */}
          {customSettings && (customSettings.cnpj || customSettings.phone || customSettings.email || customSettings.website || customSettings.address) && (
            <div className="bg-muted/30 p-4 rounded-xl space-y-2.5 border border-dashed border-border">
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Dados do Emissor</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {customSettings.company_name && (
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground">Razão Social: </span>
                    <span className="font-semibold text-foreground">{customSettings.company_name}</span>
                  </div>
                )}
                {customSettings.cnpj && (
                  <div>
                    <span className="text-muted-foreground">CNPJ: </span>
                    <span className="font-semibold text-foreground">{customSettings.cnpj}</span>
                  </div>
                )}
                {customSettings.phone && (
                  <div>
                    <span className="text-muted-foreground">Telefone: </span>
                    <span className="font-semibold text-foreground">{customSettings.phone}</span>
                  </div>
                )}
                {customSettings.email && (
                  <div>
                    <span className="text-muted-foreground">E-mail: </span>
                    <span className="font-semibold text-foreground truncate inline-block max-w-full">{customSettings.email}</span>
                  </div>
                )}
                {customSettings.website && (
                  <div>
                    <span className="text-muted-foreground">Site: </span>
                    <span className="font-semibold text-foreground truncate inline-block max-w-full">{customSettings.website}</span>
                  </div>
                )}
                {customSettings.address && (
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground">Endereço: </span>
                    <span className="font-semibold text-foreground">{customSettings.address}</span>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Divider */}
        <hr className="my-6 border-t border-border" />

        {/* Footer */}
        <div className="text-center space-y-2">
          {customSettings?.footer_message ? (
            <p className="text-[11px] font-medium text-muted-foreground whitespace-pre-line leading-relaxed">
              {customSettings.footer_message}
            </p>
          ) : (
            <p className="text-[10px] text-muted-foreground">
              Este recibo foi gerado automaticamente pelo <strong className="font-semibold">Recebify Pay</strong>.
            </p>
          )}
          <p className="text-[9px] text-muted-foreground/40 font-mono pt-2">
            Autenticação Digital: {receiptData.id ? String(receiptData.id).slice(0, 18) : "—"}...
          </p>
        </div>

      </Card>
      
      {/* Decorative Branding when viewed on Web */}
      <div className="text-center mt-8 text-xs text-muted-foreground/60 print:hidden font-medium">
        Desenvolvido por <a href="https://recebifypay.site" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors underline">Recebify Pay</a>
      </div>
    </div>
  );
}
