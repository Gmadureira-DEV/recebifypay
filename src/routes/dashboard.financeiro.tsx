import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useEffectiveUserId } from "@/lib/tenant";
import { canAccessFeatureClient } from "@/lib/gating";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { getAdvancedReportsServerFn, exportReportServerFn, type PeriodType, type AdvancedReportsData } from "@/lib/reports";
import {
  TrendingUp,
  AlertTriangle,
  DollarSign,
  Clock,
  MessageCircle,
  Users,
  Lock,
  Download,
  FileSpreadsheet,
  FileText,
  Calendar,
  Send,
  CheckCircle2,
  XCircle,
  Award
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from "recharts";

export const Route = createFileRoute("/dashboard/financeiro")({
  component: AdvancedReportsPage,
  head: () => ({ meta: [{ title: "Relatórios Avançados — Recebify Pay" }] }),
});

function AdvancedReportsPage() {
  const { user, profile } = useAuth();
  const userId = useEffectiveUserId(user?.id);
  const navigate = useNavigate();

  const [period, setPeriod] = useState<PeriodType>("30d");
  const [revenueGranularity, setRevenueGranularity] = useState<"daily" | "weekly" | "monthly">("daily");

  const getReportsSrv = useServerFn(getAdvancedReportsServerFn);
  const exportReportSrv = useServerFn(exportReportServerFn);

  const isBusiness = canAccessFeatureClient(profile, "advanced_reports");

  const { data, isLoading, refetch } = useQuery<AdvancedReportsData>({
    queryKey: ["advanced-reports", userId, period],
    queryFn: async () => {
      return await getReportsSrv({ data: { period } });
    },
    enabled: !!userId && isBusiness,
    staleTime: 1000 * 60 * 5,
  });

  const handleExport = async (format: "csv" | "excel" | "pdf") => {
    if (!isBusiness) {
      toast.error("Exportação de relatórios avançados é exclusiva do plano Business.");
      return;
    }

    toast.loading(`Gerando arquivo ${format.toUpperCase()}...`, { id: "export-report" });
    try {
      const res = await exportReportSrv({ data: { period, format } }) as any;
      
      if (res.isPdfHtml) {
        // Open PDF printable window
        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(res.htmlContent);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
            printWindow.print();
          }, 300);
        }
        toast.success("Documento pronto para impressão/salvar em PDF!", { id: "export-report" });
        return;
      }

      if (res.content) {
        const blob = new Blob(["\uFEFF" + res.content], { type: res.mimeType || "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", res.filename);
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }, 100);
        toast.success(`Relatório exportado em ${format.toUpperCase()} com sucesso!`, { id: "export-report" });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao exportar relatório.", { id: "export-report" });
    }
  };

  const revenueChartData = revenueGranularity === "daily"
    ? (data?.chartData?.dailyRevenue || [])
    : revenueGranularity === "weekly"
    ? (data?.chartData?.weeklyRevenue || [])
    : (data?.chartData?.monthlyRevenue || []);

  return (
    <main className="rp-main relative">
      {/* ── Business Feature Lock Overlay ── */}
      {!isBusiness && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/70 backdrop-blur-xs p-6 text-center z-30" style={{ minHeight: 600 }}>
          <div className="rounded-full bg-primary/10 p-4 text-primary mb-4 shadow-soft">
            <Lock className="h-8 w-8" />
          </div>
          <h3 className="font-display text-xl font-bold text-foreground">Relatórios Avançados Bloqueados</h3>
          <p className="text-sm text-muted-foreground max-w-md mt-2 mb-6">
            O módulo completo de inteligência financeira, gráficos interativos de receita, curva de inadimplência e exportações executivas (PDF, Excel, CSV) é exclusivo do plano Business.
          </p>
          <button
            onClick={() => navigate({ to: "/planos" })}
            className="btn btn-primary font-semibold shadow-md px-6 py-2.5 text-sm"
          >
            Fazer Upgrade para o Plano Business
          </button>
        </div>
      )}

      <div style={{ opacity: isBusiness ? 1 : 0.25, pointerEvents: isBusiness ? "auto" : "none" }}>
        {/* Page Header */}
        <div className="page-header flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-6">
          <div>
            <h2 style={{ fontSize: "1.45rem", fontWeight: 700, margin: 0 }}>Relatórios Avançados</h2>
            <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)", marginTop: 4 }}>
              Inteligência financeira, curva de inadimplência, performance do WhatsApp e conversão Pix.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Period selector */}
            <div className="flex items-center gap-1 bg-white border border-border rounded-md p-1 text-xs">
              <Calendar className="w-3.5 h-3.5 ml-2 text-muted-foreground" />
              <button
                className={`px-2.5 py-1 rounded-sm font-medium transition-all ${period === "7d" ? "bg-primary text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                onClick={() => setPeriod("7d")}
              >
                7D
              </button>
              <button
                className={`px-2.5 py-1 rounded-sm font-medium transition-all ${period === "30d" ? "bg-primary text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                onClick={() => setPeriod("30d")}
              >
                30D
              </button>
              <button
                className={`px-2.5 py-1 rounded-sm font-medium transition-all ${period === "month" ? "bg-primary text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                onClick={() => setPeriod("month")}
              >
                Mês Atual
              </button>
              <button
                className={`px-2.5 py-1 rounded-sm font-medium transition-all ${period === "year" ? "bg-primary text-white shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                onClick={() => setPeriod("year")}
              >
                Este Ano
              </button>
            </div>

            {/* Export buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExport("csv")}
                className="btn btn-secondary btn-sm flex items-center gap-1.5 font-medium"
                title="Exportar CSV"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                onClick={() => handleExport("excel")}
                className="btn btn-secondary btn-sm flex items-center gap-1.5 font-medium"
                title="Exportar Excel"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Excel
              </button>
              <button
                onClick={() => handleExport("pdf")}
                className="btn btn-primary btn-sm flex items-center gap-1.5 font-semibold"
                title="Imprimir / PDF"
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          </div>
        </div>

        {/* ── KPI Stat Cards Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Card 1: Receita Total */}
          <div className="card p-4 bg-white border border-border flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase tracking-wider">
              <span>Receita Total Bruta</span>
              <div className="p-2 rounded-md bg-emerald-50 text-emerald-600">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-foreground">
                {isLoading ? "..." : formatCurrency(data?.summary?.totalRevenue || 0)}
              </div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <span className="text-emerald-600 font-semibold">{data?.summary?.paidCount || 0}</span> cobranças liquidadas
              </div>
            </div>
          </div>

          {/* Card 2: Inadimplência */}
          <div className="card p-4 bg-white border border-border flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase tracking-wider">
              <span>Taxa de Inadimplência</span>
              <div className="p-2 rounded-md bg-rose-50 text-rose-600">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-rose-600">
                {isLoading ? "..." : `${data?.inadimplencia?.defaultRatePercent || 0}%`}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Total em atraso: <strong className="text-rose-600">{formatCurrency(data?.inadimplencia?.totalOverdueAmount || 0)}</strong>
              </div>
            </div>
          </div>

          {/* Card 3: Ticket Médio PIX */}
          <div className="card p-4 bg-white border border-border flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase tracking-wider">
              <span>Ticket Médio PIX</span>
              <div className="p-2 rounded-md bg-indigo-50 text-indigo-600">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-foreground">
                {isLoading ? "..." : formatCurrency(data?.pixMetrics?.averageTicket || 0)}
              </div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-muted-foreground" />
                Tempo médio até pago: <strong>{data?.pixMetrics?.averagePaymentTimeHours || 0}h</strong>
              </div>
            </div>
          </div>

          {/* Card 4: Conversão WhatsApp */}
          <div className="card p-4 bg-white border border-border flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase tracking-wider">
              <span>Conversão WhatsApp</span>
              <div className="p-2 rounded-md bg-emerald-50 text-emerald-600">
                <MessageCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-emerald-600">
                {isLoading ? "..." : `${data?.whatsappMetrics?.conversionRatePercent || 0}%`}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                <span>{data?.whatsappMetrics?.totalSent || 0} msgs enviadas</span> • <strong className="text-emerald-700">{data?.whatsappMetrics?.convertedChargesCount || 0} pagas</strong>
              </div>
            </div>
          </div>
        </div>

        {/* ── Charts Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Chart 1: Receita no Tempo (2 colunas) */}
          <div className="card p-5 bg-white border border-border lg:col-span-2 flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" /> Receita no Tempo
                </h3>
                <p className="text-xs text-muted-foreground">Evolução dos recebimentos liquidados via Pix</p>
              </div>

              <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-md text-xs">
                <button
                  onClick={() => setRevenueGranularity("daily")}
                  className={`px-2 py-0.5 rounded-sm font-medium transition-all ${revenueGranularity === "daily" ? "bg-white text-foreground shadow-xs" : "text-muted-foreground"}`}
                >
                  Diário
                </button>
                <button
                  onClick={() => setRevenueGranularity("weekly")}
                  className={`px-2 py-0.5 rounded-sm font-medium transition-all ${revenueGranularity === "weekly" ? "bg-white text-foreground shadow-xs" : "text-muted-foreground"}`}
                >
                  Semanal
                </button>
                <button
                  onClick={() => setRevenueGranularity("monthly")}
                  className={`px-2 py-0.5 rounded-sm font-medium transition-all ${revenueGranularity === "monthly" ? "bg-white text-foreground shadow-xs" : "text-muted-foreground"}`}
                >
                  Mensal
                </button>
              </div>
            </div>

            <div className="h-64 w-full mt-2">
              {isLoading ? (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">Carregando gráfico...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="label" stroke="#9ca3af" fontSize={11} tickLine={false} />
                    <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                    <Tooltip
                      formatter={(val: any) => [formatCurrency(Number(val)), "Receita"]}
                      contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)", fontSize: 12 }}
                    />
                    <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 2: Distribuição por Status (1 coluna) */}
          <div className="card p-5 bg-white border border-border flex flex-col justify-between shadow-xs">
            <div>
              <h3 className="font-bold text-base text-foreground mb-1">Distribuição de Status</h3>
              <p className="text-xs text-muted-foreground">Proporção de cobranças emitidas</p>
            </div>

            <div className="h-48 w-full my-3 flex items-center justify-center">
              {isLoading ? (
                <div className="text-xs text-muted-foreground">Carregando gráfico...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.chartData?.statusDistribution || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {(data?.chartData?.statusDistribution || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: any, name: any) => [`${val} cobranças`, name]} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
              {(data?.chartData?.statusDistribution || []).map((item) => (
                <div key={item.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-muted-foreground">{item.name}:</span>
                  <strong className="text-foreground font-semibold ml-auto">{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Tables Section ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Table 1: Top Melhores Clientes */}
          <div className="card p-5 bg-white border border-border shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" /> Ranking Top Clientes
                </h3>
                <p className="text-xs text-muted-foreground">Maiores pagadores do período</p>
              </div>
              <span className="badge badge-success text-[0.65rem] px-2 py-0.5">Faturamento acumulado</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 text-muted-foreground uppercase text-[0.68rem] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">Cliente</th>
                    <th className="py-2.5 px-3 font-semibold">Pagas</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total Pago</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(data?.clientMetrics?.topClients || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-muted-foreground">Nenhum pagamento registrado no período.</td>
                    </tr>
                  ) : (
                    (data?.clientMetrics?.topClients || []).map((c, idx) => (
                      <tr key={c.clientId} className="hover:bg-muted/20">
                        <td className="py-2.5 px-3 font-bold text-muted-foreground">
                          {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-foreground">
                          {c.name}
                          {c.phone && <span className="block text-[0.68rem] font-normal text-muted-foreground">{c.phone}</span>}
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground font-medium">{c.paidCount} faturas</td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-emerald-600">
                          {formatCurrency(c.totalPaid)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table 2: Clientes Inadimplentes */}
          <div className="card p-5 bg-white border border-border shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500" /> Clientes Inadimplentes
                </h3>
                <p className="text-xs text-muted-foreground">Cobranças vencidas pendentes de ação</p>
              </div>
              <span className="badge badge-danger text-[0.65rem] px-2 py-0.5">Cobrança pendente</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 text-muted-foreground uppercase text-[0.68rem] border-b border-border">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Cliente</th>
                    <th className="py-2.5 px-3 font-semibold">Atraso</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Valor Atrasado</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(data?.inadimplencia?.clientsList || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-emerald-600 font-medium">Nenhum cliente inadimplente no momento! 🎉</td>
                    </tr>
                  ) : (
                    (data?.inadimplencia?.clientsList || []).map((c) => (
                      <tr key={c.clientId} className="hover:bg-muted/20">
                        <td className="py-2.5 px-3 font-semibold text-foreground">
                          {c.name}
                          {c.phone && <span className="block text-[0.68rem] font-normal text-muted-foreground">{c.phone}</span>}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-rose-600">
                          {c.daysOverdue} dias <span className="text-muted-foreground">({c.overdueCount} {c.overdueCount === 1 ? "fatura" : "faturas"})</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold text-rose-600">
                          {formatCurrency(c.totalOverdueAmount)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => {
                              if (!c.phone) return toast.error("Telefone indisponível para este cliente.");
                              const msg = encodeURIComponent(`Olá ${c.name}! Notamos que existe uma cobrança pendente de R$ ${c.totalOverdueAmount.toFixed(2)}. Poderia nos confirmar a previsão de pagamento?`);
                              window.open(`https://wa.me/${c.phone.replace(/\D/g, "")}?text=${msg}`, "_blank");
                            }}
                            className="btn btn-ghost btn-xs text-emerald-600 hover:text-emerald-700 font-bold"
                            title="Cobrar via WhatsApp"
                          >
                            <Send className="w-3 h-3 mr-1" /> Cobrar
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
