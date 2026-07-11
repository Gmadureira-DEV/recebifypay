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

export const Route = createFileRoute("/dashboard/recibos/")({
  component: DashboardRecibosList,
  head: () => ({ meta: [{ title: "Recibos — Recebify Pay" }] }),
});

function DashboardRecibosList() {
  const { user } = useAuth();
  const simulatedUserId = useEffectiveUserId(user?.id);
  const listReceipts = useServerFn(listReceiptsServerFn);
  const resendReceipt = useServerFn(resendReceiptServerFn);

  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [resendingId, setResendingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const payload = simulatedUserId && simulatedUserId !== user?.id
        ? { status: filter, simulatedUserId }
        : { status: filter };
      const data = await listReceipts({ data: payload });
      setReceipts(data || []);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao carregar recibos: " + (err.message || err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      load();
    }
  }, [user?.id, filter, simulatedUserId]);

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

  const handleDownloadPlaceholder = () => {
    toast.info("A geração direta de arquivos PDF estará disponível em breve. Utilize a opção de visualização e escolha 'Salvar como PDF' na tela de impressão.");
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
  };

  const formatDate = (val: string) => {
    if (!val) return "—";
    return new Date(val).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  };

  return (
    <>
      <DashboardHeader
        title="Recibos"
        subtitle={loading ? "Carregando comprovantes…" : `${filteredList.length} ${filteredList.length === 1 ? "recibo emitido" : "recibos emitidos"}`}
      />

      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        {/* Search and Filter Panel */}
        <Card className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por cliente ou número de recibo..."
                className="pl-9"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {([
                ["all", "Todos"],
                ["sent", "Enviados"],
                ["pending", "Pendentes"],
                ["failed", "Falhas"],
              ] as const).map(([k, l]) => (
                <Badge
                  key={k}
                  variant={filter === k ? "default" : "outline"}
                  className={`cursor-pointer ${filter === k ? "gradient-primary text-primary-foreground border-0" : ""}`}
                  onClick={() => setFilter(k)}
                >
                  {l}
                </Badge>
              ))}
            </div>
          </div>
        </Card>

        {/* List Card */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data de Emissão</TableHead>
                  <TableHead className="w-[200px] text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                      {loading ? "Carregando comprovantes…" : "Nenhum recibo emitido encontrado."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredList.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-semibold text-xs tracking-wider uppercase">
                        {r.receipt_number}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{r.users_clients?.name ?? "—"}</div>
                        <div className="text-[10px] text-muted-foreground">{r.users_clients?.phone ?? ""}</div>
                      </TableCell>
                      <TableCell className="font-semibold text-sm">
                        {formatCurrency(r.amount)}
                      </TableCell>
                      <TableCell>
                        {r.status === "sent" && (
                          <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0 font-medium inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Enviado
                          </Badge>
                        )}
                        {r.status === "pending" && (
                          <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 border-0 font-medium inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Pendente
                          </Badge>
                        )}
                        {r.status === "failed" && (
                          <Badge className="bg-destructive/15 text-destructive hover:bg-destructive/15 border-0 font-medium inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                            Falha no Envio
                          </Badge>
                        )}
                        {r.status === "draft" && (
                          <Badge className="bg-slate-500/15 text-slate-700 hover:bg-slate-500/15 border-0 font-medium inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                            Rascunho
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(r.issued_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            asChild
                            size="icon"
                            variant="ghost"
                            title="Visualizar Detalhes"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          >
                            <Link to="/dashboard/recibos/$receiptId" params={{ receiptId: r.id }}>
                              <Eye className="h-4.5 w-4.5" />
                            </Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Reenviar pelo WhatsApp"
                            onClick={() => handleResend(r.id)}
                            disabled={resendingId === r.id}
                            className="h-8 w-8 text-primary hover:bg-primary/10"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Baixar Comprovante"
                            onClick={handleDownloadPlaceholder}
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          >
                            <Download className="h-4.5 w-4.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </>
  );
}
