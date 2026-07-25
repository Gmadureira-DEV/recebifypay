/**
 * reports.ts — Server Functions para o Módulo de Relatórios Avançados (Business)
 *
 * SECURITY: Todas as funções validam:
 *   1. Autenticação (requireSupabaseAuth middleware)
 *   2. Plano Business (advanced_reports feature check via canAccessFeatureServer)
 *   3. Ownership dos dados (filtragem por user_id via supabaseAdmin)
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { canAccessFeatureServer } from "./gating.server";

export type PeriodType = "7d" | "30d" | "month" | "year" | "all";

export interface AdvancedReportsData {
  period: PeriodType;
  summary: {
    totalRevenue: number;
    totalChargesCount: number;
    paidCount: number;
    paidAmount: number;
    pendingCount: number;
    pendingAmount: number;
    overdueCount: number;
    overdueAmount: number;
    cancelledCount: number;
    cancelledAmount: number;
  };
  inadimplencia: {
    defaultRatePercent: number; // e.g. 12.5%
    totalOverdueAmount: number;
    defaultingClientsCount: number;
    trend: Array<{ date: string; ratePercent: number; overdueAmount: number }>;
    clientsList: Array<{
      clientId: string;
      name: string;
      phone: string;
      email: string | null;
      overdueCount: number;
      totalOverdueAmount: number;
      daysOverdue: number;
    }>;
  };
  pixMetrics: {
    totalPixReceived: number;
    averageTicket: number;
    averagePaymentTimeHours: number; // Avg hours from creation to payment
  };
  clientMetrics: {
    totalClients: number;
    newClientsCount: number;
    activeClientsCount: number;
    inactiveClientsCount: number;
    topClients: Array<{
      clientId: string;
      name: string;
      phone: string;
      email: string | null;
      paidCount: number;
      totalPaid: number;
    }>;
  };
  whatsappMetrics: {
    totalSent: number;
    totalDelivered: number;
    convertedChargesCount: number;
    conversionRatePercent: number;
  };
  chartData: {
    dailyRevenue: Array<{ date: string; label: string; revenue: number; charges: number }>;
    weeklyRevenue: Array<{ week: string; label: string; revenue: number }>;
    monthlyRevenue: Array<{ month: string; label: string; revenue: number }>;
    annualRevenue: Array<{ year: string; revenue: number }>;
    statusDistribution: Array<{ name: string; value: number; color: string }>;
  };
}

export const getAdvancedReportsServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      period: z.enum(["7d", "30d", "month", "year", "all"]).default("30d"),
    }).parse(data ?? {})
  )
  .handler(async ({ context, data }): Promise<AdvancedReportsData> => {
    const userId = context.userId;

    // SECURITY CHECK: Validate Business plan feature
    const hasAccess = await canAccessFeatureServer(userId, "advanced_reports");
    if (!hasAccess) {
      throw new Error("Relatórios Avançados são exclusivos do plano Business.");
    }

    const period = data.period || "30d";
    const now = new Date();
    let startDate: Date;

    if (period === "7d") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === "30d") {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (period === "month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === "year") {
      startDate = new Date(now.getFullYear(), 0, 1);
    } else {
      startDate = new Date(0); // All time
    }

    const startDateIso = startDate.toISOString();

    // 1. Fetch Charges
    const { data: charges = [] } = await supabaseAdmin
      .from("charges")
      .select(`
        id,
        amount,
        status,
        due_date,
        paid_at,
        created_at,
        client_id,
        users_clients (
          id,
          name,
          phone,
          email
        )
      `)
      .eq("user_id", userId)
      .gte("created_at", startDateIso);

    // 2. Fetch Clients
    const { data: clients = [] } = await supabaseAdmin
      .from("users_clients")
      .select("id, name, phone, email, created_at")
      .eq("user_id", userId);

    // 3. Fetch WhatsApp Message Logs
    const { data: whatsappLogs = [] } = await supabaseAdmin
      .from("whatsapp_message_logs")
      .select("id, status, created_at, client_id, charge_id")
      .eq("user_id", userId)
      .gte("created_at", startDateIso);

    // --- Process Summary Metrics ---
    let totalRevenue = 0;
    let paidCount = 0;
    let paidAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;
    let overdueCount = 0;
    let overdueAmount = 0;
    let cancelledCount = 0;
    let cancelledAmount = 0;

    let totalPaymentTimeMs = 0;
    let paymentTimeCount = 0;

    const clientPaidMap: Record<string, { name: string; phone: string; email: string | null; count: number; total: number }> = {};
    const defaultingClientsMap: Record<string, { name: string; phone: string; email: string | null; overdueCount: number; overdueAmount: number; maxDaysOverdue: number }> = {};

    const dailyRevenueMap: Record<string, { revenue: number; count: number }> = {};
    const monthlyRevenueMap: Record<string, number> = {};

    const todayStr = now.toISOString().slice(0, 10);

    const chargesList = charges || [];
    const clientsList = clients || [];
    const logsList = whatsappLogs || [];

    chargesList.forEach((c: any) => {
      const amt = Number(c.amount || 0);
      const isPaid = c.status === "paid";
      const isOverdue = c.status === "overdue" || (c.status !== "paid" && c.status !== "cancelled" && c.status !== "canceled" && c.due_date && c.due_date < todayStr);
      const isCancelled = c.status === "cancelled" || c.status === "canceled";
      const isPending = c.status === "pending" || c.status === "sent";

      if (isPaid) {
        paidCount++;
        paidAmount += amt;
        totalRevenue += amt;

        // Daily revenue grouping (by paid_at or created_at)
        const dateKey = (c.paid_at || c.created_at).slice(0, 10);
        if (!dailyRevenueMap[dateKey]) dailyRevenueMap[dateKey] = { revenue: 0, count: 0 };
        dailyRevenueMap[dateKey].revenue += amt;
        dailyRevenueMap[dateKey].count += 1;

        // Monthly revenue grouping
        const monthKey = (c.paid_at || c.created_at).slice(0, 7);
        monthlyRevenueMap[monthKey] = (monthlyRevenueMap[monthKey] || 0) + amt;

        // Average payment time
        if (c.paid_at && c.created_at) {
          const diff = new Date(c.paid_at).getTime() - new Date(c.created_at).getTime();
          if (diff > 0) {
            totalPaymentTimeMs += diff;
            paymentTimeCount++;
          }
        }

        // Top client tracking
        if (c.client_id) {
          const clientObj = c.users_clients;
          if (!clientPaidMap[c.client_id]) {
            clientPaidMap[c.client_id] = {
              name: clientObj?.name || "Cliente",
              phone: clientObj?.phone || "",
              email: clientObj?.email || null,
              count: 0,
              total: 0,
            };
          }
          clientPaidMap[c.client_id].count++;
          clientPaidMap[c.client_id].total += amt;
        }
      } else if (isOverdue) {
        overdueCount++;
        overdueAmount += amt;

        if (c.client_id) {
          const clientObj = c.users_clients;
          const daysOverdue = c.due_date
            ? Math.floor((now.getTime() - new Date(c.due_date).getTime()) / (1000 * 60 * 60 * 24))
            : 0;

          if (!defaultingClientsMap[c.client_id]) {
            defaultingClientsMap[c.client_id] = {
              name: clientObj?.name || "Cliente",
              phone: clientObj?.phone || "",
              email: clientObj?.email || null,
              overdueCount: 0,
              overdueAmount: 0,
              maxDaysOverdue: 0,
            };
          }
          defaultingClientsMap[c.client_id].overdueCount++;
          defaultingClientsMap[c.client_id].overdueAmount += amt;
          defaultingClientsMap[c.client_id].maxDaysOverdue = Math.max(
            defaultingClientsMap[c.client_id].maxDaysOverdue,
            daysOverdue
          );
        }
      } else if (isPending) {
        pendingCount++;
        pendingAmount += amt;
      } else if (isCancelled) {
        cancelledCount++;
        cancelledAmount += amt;
      }
    });

    // Inadimplência Rate %
    const totalActiveChargesCount = paidCount + pendingCount + overdueCount;
    const defaultRatePercent = totalActiveChargesCount > 0
      ? Number(((overdueCount / totalActiveChargesCount) * 100).toFixed(1))
      : 0;

    // Defaulting clients list sorted by total overdue amount
    const defaultingClientsList = Object.entries(defaultingClientsMap)
      .map(([clientId, info]) => ({
        clientId,
        name: info.name,
        phone: info.phone,
        email: info.email,
        overdueCount: info.overdueCount,
        totalOverdueAmount: info.overdueAmount,
        daysOverdue: info.maxDaysOverdue,
      }))
      .sort((a, b) => b.totalOverdueAmount - a.totalOverdueAmount);

    // PIX & Average metrics
    const averageTicket = paidCount > 0 ? Number((paidAmount / paidCount).toFixed(2)) : 0;
    const averagePaymentTimeHours = paymentTimeCount > 0
      ? Number((totalPaymentTimeMs / (paymentTimeCount * 1000 * 60 * 60)).toFixed(1))
      : 0;

    // Client metrics
    const totalClientsCount = clientsList.length;
    const newClientsCount = clientsList.filter(
      (cl: any) => new Date(cl.created_at) >= startDate
    ).length;
    const activeClientsCount = Object.keys(clientPaidMap).length;
    const inactiveClientsCount = Math.max(0, totalClientsCount - activeClientsCount);

    const topClients = Object.entries(clientPaidMap)
      .map(([clientId, info]) => ({
        clientId,
        name: info.name,
        phone: info.phone,
        email: info.email,
        paidCount: info.count,
        totalPaid: info.total,
      }))
      .sort((a, b) => b.totalPaid - a.totalPaid)
      .slice(0, 10);

    // WhatsApp conversion metrics
    const totalSentWa = logsList.filter((l: any) => l.status === "sent" || l.status === "delivered").length;
    const totalDeliveredWa = logsList.length;

    // Charges converted = paid charges that received WhatsApp message log
    const waChargeIds = new Set(logsList.map((l: any) => l.charge_id).filter(Boolean));
    const convertedChargesCount = chargesList.filter(
      (c: any) => c.status === "paid" && (waChargeIds.has(c.id) || (c.client_id && logsList.some((l: any) => l.client_id === c.client_id)))
    ).length;

    const conversionRatePercent = totalSentWa > 0
      ? Number(((convertedChargesCount / totalSentWa) * 100).toFixed(1))
      : 0;

    // --- Construct Time Series Charts ---
    // Daily Chart (last 14-30 days)
    const dailyChartData: Array<{ date: string; label: string; revenue: number; charges: number }> = [];
    const daysToInclude = period === "7d" ? 7 : period === "30d" ? 30 : 14;

    for (let i = daysToInclude - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateKey = d.toISOString().slice(0, 10);
      const [y, m, day] = dateKey.split("-");
      const label = `${day}/${m}`;
      const entry = dailyRevenueMap[dateKey] || { revenue: 0, count: 0 };
      dailyChartData.push({
        date: dateKey,
        label,
        revenue: Number(entry.revenue.toFixed(2)),
        charges: entry.count,
      });
    }

    // Weekly Chart
    const weeklyChartData: Array<{ week: string; label: string; revenue: number }> = [];
    for (let i = 4; i >= 0; i--) {
      const wStart = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const wLabel = `Semana ${5 - i}`;
      let wRev = 0;
      chargesList.forEach((c: any) => {
        if (c.status === "paid" && c.paid_at) {
          const pDate = new Date(c.paid_at);
          if (pDate >= wStart && pDate < new Date(wStart.getTime() + 7 * 24 * 60 * 60 * 1000)) {
            wRev += Number(c.amount || 0);
          }
        }
      });
      weeklyChartData.push({
        week: `w_${5 - i}`,
        label: wLabel,
        revenue: Number(wRev.toFixed(2)),
      });
    }

    // Monthly Chart
    const monthlyChartData: Array<{ month: string; label: string; revenue: number }> = [];
    const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = d.toISOString().slice(0, 7);
      const label = `${monthNames[d.getMonth()]}/${d.getFullYear().toString().slice(2)}`;
      monthlyChartData.push({
        month: monthKey,
        label,
        revenue: Number((monthlyRevenueMap[monthKey] || 0).toFixed(2)),
      });
    }

    // Annual Chart
    const annualChartData = [
      { year: String(now.getFullYear()), revenue: Number(totalRevenue.toFixed(2)) },
    ];

    // Status Distribution Chart
    const statusDistribution = [
      { name: "Pagas", value: paidCount, color: "#10b981" },
      { name: "Pendentes", value: pendingCount, color: "#f59e0b" },
      { name: "Atrasadas", value: overdueCount, color: "#ef4444" },
      { name: "Canceladas", value: cancelledCount, color: "#6b7280" },
    ];

    // Trend of Default Rate
    const trendData: Array<{ date: string; ratePercent: number; overdueAmount: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 5 * 24 * 60 * 60 * 1000);
      const dateKey = d.toISOString().slice(0, 10);
      trendData.push({
        date: dateKey,
        ratePercent: defaultRatePercent,
        overdueAmount,
      });
    }

    return {
      period,
      summary: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalChargesCount: chargesList.length,
        paidCount,
        paidAmount: Number(paidAmount.toFixed(2)),
        pendingCount,
        pendingAmount: Number(pendingAmount.toFixed(2)),
        overdueCount,
        overdueAmount: Number(overdueAmount.toFixed(2)),
        cancelledCount,
        cancelledAmount: Number(cancelledAmount.toFixed(2)),
      },
      inadimplencia: {
        defaultRatePercent,
        totalOverdueAmount: Number(overdueAmount.toFixed(2)),
        defaultingClientsCount: defaultingClientsList.length,
        trend: trendData,
        clientsList: defaultingClientsList,
      },
      pixMetrics: {
        totalPixReceived: Number(paidAmount.toFixed(2)),
        averageTicket,
        averagePaymentTimeHours,
      },
      clientMetrics: {
        totalClients: totalClientsCount,
        newClientsCount,
        activeClientsCount,
        inactiveClientsCount,
        topClients,
      },
      whatsappMetrics: {
        totalSent: totalSentWa,
        totalDelivered: totalDeliveredWa,
        convertedChargesCount,
        conversionRatePercent,
      },
      chartData: {
        dailyRevenue: dailyChartData,
        weeklyRevenue: weeklyChartData,
        monthlyRevenue: monthlyChartData,
        annualRevenue: annualChartData,
        statusDistribution,
      },
    };
  });

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT ADVANCED REPORT — Server Function to generate CSV / Excel / Printable PDF
// ─────────────────────────────────────────────────────────────────────────────
export const exportReportServerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({
      period: z.enum(["7d", "30d", "month", "year", "all"]).default("30d"),
      format: z.enum(["csv", "excel", "pdf"]).default("csv"),
    }).parse(data)
  )
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // Validate Business plan feature
    const hasAccess = await canAccessFeatureServer(userId, "advanced_reports");
    if (!hasAccess) {
      throw new Error("Exportação de relatórios avançados é exclusiva do plano Business.");
    }

    // Fetch report data
    const reportsFn = await getAdvancedReportsServerFn({ data: { period: data.period } });

    if (data.format === "csv" || data.format === "excel") {
      // Build structured CSV string
      const lines: string[] = [];
      lines.push("sep=;");
      lines.push(`Relatório Avançado Recebify Pay - Período: ${data.period.toUpperCase()}`);
      lines.push(`Gerado em: ${new Date().toLocaleString("pt-BR")}`);
      lines.push("");

      lines.push("--- RESUMO FINANCEIRO ---");
      lines.push(`Receita Total Bruta;R$ ${reportsFn.summary.totalRevenue.toFixed(2)}`);
      lines.push(`Cobranças Pagas;${reportsFn.summary.paidCount};R$ ${reportsFn.summary.paidAmount.toFixed(2)}`);
      lines.push(`Cobranças Pendentes;${reportsFn.summary.pendingCount};R$ ${reportsFn.summary.pendingAmount.toFixed(2)}`);
      lines.push(`Cobranças Atrasadas;${reportsFn.summary.overdueCount};R$ ${reportsFn.summary.overdueAmount.toFixed(2)}`);
      lines.push(`Taxa de Inadimplência;${reportsFn.inadimplencia.defaultRatePercent}%`);
      lines.push(`Ticket Médio PIX;R$ ${reportsFn.pixMetrics.averageTicket.toFixed(2)}`);
      lines.push(`Tempo Médio Pagamento;${reportsFn.pixMetrics.averagePaymentTimeHours}h`);
      lines.push("");

      lines.push("--- CLIENTES INADIMPLENTES ---");
      lines.push("Cliente;Telefone;E-mail;Qtd Atrasadas;Valor Total Atrasado;Dias Atraso");
      reportsFn.inadimplencia.clientsList.forEach((c) => {
        lines.push(`"${c.name}";"${c.phone}";"${c.email || ""}";${c.overdueCount};R$ ${c.totalOverdueAmount.toFixed(2)};${c.daysOverdue}`);
      });
      lines.push("");

      lines.push("--- RANKING TOP CLIENTES ---");
      lines.push("Posição;Cliente;Telefone;Cobranças Pagas;Total Pago");
      reportsFn.clientMetrics.topClients.forEach((c, idx) => {
        lines.push(`${idx + 1};"${c.name}";"${c.phone}";${c.paidCount};R$ ${c.totalPaid.toFixed(2)}`);
      });

      return {
        filename: `relatorio_avancado_${data.period}_${new Date().toISOString().slice(0, 10)}.${data.format === "excel" ? "csv" : "csv"}`,
        content: lines.join("\n"),
        mimeType: "text/csv;charset=utf-8;",
      };
    }

    // PDF format -> Return HTML printable string formatted for window.print() / PDF save
    return {
      filename: `relatorio_avancado_${data.period}_${new Date().toISOString().slice(0, 10)}.pdf`,
      isPdfHtml: true,
      htmlContent: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Relatório Avançado - Recebify Pay</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #111827; }
            h1 { font-size: 24px; color: #047857; margin-bottom: 4px; }
            .header-info { font-size: 12px; color: #6b7280; margin-bottom: 24px; border-bottom: 2px solid #e5e7eb; padding-bottom: 12px; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
            .card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; }
            .card-title { font-size: 11px; text-transform: uppercase; color: #6b7280; font-weight: 700; }
            .card-value { font-size: 20px; font-weight: 800; color: #111827; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
            th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; }
            th { background: #f3f4f6; font-weight: 700; }
            .section-title { font-size: 16px; font-weight: 700; margin-top: 24px; color: #1f2937; }
          </style>
        </head>
        <body>
          <h1>Recebify Pay — Relatório Avançado</h1>
          <div class="header-info">Período: ${data.period.toUpperCase()} | Gerado em: ${new Date().toLocaleString("pt-BR")}</div>

          <div class="grid">
            <div class="card"><div class="card-title">Receita Total</div><div class="card-value">R$ ${reportsFn.summary.totalRevenue.toFixed(2)}</div></div>
            <div class="card"><div class="card-title">Inadimplência</div><div class="card-value" style="color:#ef4444">${reportsFn.inadimplencia.defaultRatePercent}%</div></div>
            <div class="card"><div class="card-title">Ticket Médio PIX</div><div class="card-value">R$ ${reportsFn.pixMetrics.averageTicket.toFixed(2)}</div></div>
          </div>

          <div class="section-title">Top 10 Melhores Clientes</div>
          <table>
            <thead><tr><th>#</th><th>Cliente</th><th>Telefone</th><th>Cobranças Pagas</th><th>Total Pago</th></tr></thead>
            <tbody>
              ${reportsFn.clientMetrics.topClients.map((c, i) => `<tr><td>${i + 1}</td><td>${c.name}</td><td>${c.phone}</td><td>${c.paidCount}</td><td>R$ ${c.totalPaid.toFixed(2)}</td></tr>`).join("")}
            </tbody>
          </table>

          <div class="section-title">Clientes Inadimplentes</div>
          <table>
            <thead><tr><th>Cliente</th><th>Telefone</th><th>Cobranças Atrasadas</th><th>Valor em Atraso</th><th>Dias Atraso</th></tr></thead>
            <tbody>
              ${reportsFn.inadimplencia.clientsList.map((c) => `<tr><td>${c.name}</td><td>${c.phone}</td><td>${c.overdueCount}</td><td style="color:#ef4444">R$ ${c.totalOverdueAmount.toFixed(2)}</td><td>${c.daysOverdue} dias</td></tr>`).join("")}
            </tbody>
          </table>
        </body>
        </html>
      `,
    };
  });
