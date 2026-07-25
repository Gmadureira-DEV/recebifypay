import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth, type PlanType } from "@/hooks/use-auth";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useEffectiveUserId } from "@/lib/tenant";
import { trackDashboardViewed } from "@/lib/pixel";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/dashboard/")(({
  component: DashboardHome,
}));

const STARTER_LIMIT = 30;

type Charge = {
  id: string;
  amount: number;
  due_date: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
  client_id: string | null;
  users_clients?: { name: string } | null;
};

const fmt = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

const STATUS_LABELS: Record<string, string> = {
  paid: "Pago",
  pending: "Pendente",
  sent: "Enviado",
  overdue: "Atrasado",
  cancelled: "Cancelado",
  canceled: "Cancelado",
};

function StatusBadge({ status }: { status: string }) {
  if (status === "paid")
    return <span className="badge badge-success"><span className="badge-dot" />Pago</span>;
  if (status === "pending")
    return <span className="badge badge-warning"><span className="badge-dot" />Pendente</span>;
  if (status === "sent")
    return <span className="badge badge-info"><span className="badge-dot" />Enviado</span>;
  if (status === "overdue")
    return <span className="badge badge-danger"><span className="badge-dot" style={{ animation: "pulse 2s infinite" }} />Atrasado</span>;
  if (status === "cancelled" || status === "canceled")
    return <span className="badge badge-muted"><span className="badge-dot" />Cancelado</span>;
  return <span className="badge badge-muted">{status}</span>;
}

function DashboardHome() {
  const { user, profile } = useAuth();
  const resolvedUserId = useEffectiveUserId(user?.id);

  useEffect(() => { trackDashboardViewed(); }, []);

  const fullName = profile?.display_name ?? user?.email?.split("@")[0] ?? "por aí";
  const firstName = fullName.split(" ")[0];
  const plan: PlanType = (profile?.plan as PlanType) ?? "starter";

  const { data: rawCharges = [] } = useQuery({
    queryKey: ["charges", resolvedUserId],
    queryFn: async () => {
      if (!resolvedUserId) return [];
      const { data, error } = await supabase
        .from("charges")
        .select("id, amount, due_date, status, paid_at, created_at, client_id, users_clients(name)")
        .eq("user_id", resolvedUserId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as Charge[]) ?? [];
    },
    enabled: !!resolvedUserId,
    staleTime: 1000 * 60 * 5,
  });

  const charges = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    return rawCharges.map((c) => {
      const isPastDue = c.due_date && c.due_date < todayStr;
      const isUnpaid = c.status !== "paid" && c.status !== "canceled" && c.status !== "cancelled";
      if (isPastDue && isUnpaid && c.status !== "overdue") {
        return { ...c, status: "overdue" };
      }
      return c;
    });
  }, [rawCharges]);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const in7 = new Date(); in7.setDate(in7.getDate() + 7);

  const paidCharges = charges.filter(c => c.status === "paid");
  const pendingCharges = charges.filter(c => c.status === "pending" || c.status === "sent");
  const overdueCharges = charges.filter(c => c.status === "overdue");
  const cancelledCharges = charges.filter(c => c.status === "cancelled" || c.status === "canceled");

  const upcoming = charges
    .filter(c => c.due_date && (c.status === "pending" || c.status === "sent"))
    .filter(c => { const d = new Date(c.due_date! + "T00:00:00"); return d >= now && d <= in7; })
    .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1))
    .slice(0, 5);

  const recent = charges.slice(0, 5);
  const sum = (arr: Charge[]) => arr.reduce((s, c) => s + Number(c.amount), 0);
  const paidSum = sum(paidCharges);
  const pendingSum = sum(pendingCharges);
  const overdueSum = sum(overdueCharges);
  const valorRecebido = paidSum;
  const valorPendente = pendingSum + overdueSum;
  const totalBase = paidSum + overdueSum + pendingSum;
  const inadimplenciaRate = totalBase > 0 ? (overdueSum / totalBase) * 100 : 0;
  const starterUsed = charges.filter(c => new Date(c.created_at) >= monthStart).length;
  const metaMensal = Math.max(valorRecebido, 1);
  const metaGoal = metaMensal > 0 ? Math.min(100, (valorRecebido / (valorRecebido * 1.35 || 1)) * 100) : 0;

  // Simulated bar chart data (últimos 6 meses com dados reais do mês atual)
  const chartBars = [35, 48, 60, 52, 70, Math.min(100, Math.max(10, (valorRecebido / Math.max(valorRecebido, 1000)) * 100))];
  const chartLabels = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"];

  return (
    <main className="rp-main">
      {/* Starter trial banner */}
      {plan === "starter" && (
        <div className="trial-banner">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <svg style={{ width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>Você está no período de teste. Restam <strong>{STARTER_LIMIT - starterUsed} cobranças</strong> neste mês. Faça o upgrade para cobrar sem limites.</span>
          </div>
          <Link to="/planos" className="btn btn-primary btn-sm" style={{ background: "#b45309", borderColor: "#b45309", fontWeight: 700 }}>
            Fazer Upgrade
          </Link>
        </div>
      )}

      {/* Page header */}
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexGrow: 1 }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 800 }}>Painel de Controle</h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ cursor: "pointer", color: "var(--fg-light)" }}>
            <svg style={{ width: 20, height: 20 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </div>
          <Link to="/dashboard/clientes" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
            + Adicionar Cobrança
          </Link>
        </div>
      </div>

      {/* KPI grid */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: "0.72rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase" }}>Visão Geral da Carteira</span>
          <span style={{ fontSize: "0.72rem", color: "var(--fg-light)", fontStyle: "italic" }}>
            {charges.length} cobranças no total
          </span>
        </div>
        <div className="kpi-grid">
          <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.65rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase" }}>Receita Pix</span>
            <h3 style={{ fontSize: "1.35rem", fontWeight: 800, marginTop: 6 }}>{fmt(valorRecebido)}</h3>
            <span style={{ fontSize: "0.7rem", color: "var(--success-color)", fontWeight: 700 }}>
              {paidCharges.length} faturas pagas
            </span>
          </div>
          <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.65rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase" }}>Inadimplência</span>
            <h3 style={{ fontSize: "1.35rem", fontWeight: 800, marginTop: 6 }}>{inadimplenciaRate.toFixed(1)}%</h3>
            <span style={{ fontSize: "0.7rem", color: overdueCharges.length > 0 ? "var(--danger-color)" : "var(--success-color)", fontWeight: 700 }}>
              {overdueCharges.length > 0 ? `${overdueCharges.length} em atraso` : "Queda"}
            </span>
          </div>
          <div className="card" style={{ padding: 16, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.65rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase" }}>A Receber</span>
            <h3 style={{ fontSize: "1.35rem", fontWeight: 800, marginTop: 6 }}>{fmt(valorPendente)}</h3>
            <span style={{ fontSize: "0.7rem", color: "var(--warning-color)", fontWeight: 700 }}>
              {pendingCharges.length + overdueCharges.length} pendentes
            </span>
          </div>
        </div>
      </div>

      {/* Insights grid */}
      <div className="dashboard-insights-grid">
        {/* Column 1: actions + chart */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Ações necessárias */}
          <div className="card" style={{ background: "white" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1px solid var(--fg-border)", paddingBottom: 12, marginBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: "0.95rem", fontWeight: 800 }}>Ações Necessárias</h3>
                <p style={{ fontSize: "0.75rem", color: "var(--fg-muted)", marginTop: 4 }}>Cobranças pendentes que exigem atenção.</p>
              </div>
              {overdueCharges.length > 0 && (
                <span className="badge badge-danger">{overdueCharges.length} Pendentes</span>
              )}
            </div>

            {/* WhatsApp status notice */}
            {profile?.whatsapp_connected ? (
              <div style={{ background: "#f0fdf4", border: "1px solid #dcfce7", borderRadius: "var(--radius-sm)", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ position: "relative", display: "flex", height: 8, width: 8 }}>
                    <span style={{ position: "relative", display: "inline-flex", borderRadius: 9999, height: 8, width: 8, backgroundColor: "#10b981" }} />
                  </span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#15803d" }}>Disparador WhatsApp Conectado</span>
                </div>
                <Link to="/dashboard/configuracoes" style={{ fontSize: "0.75rem", color: "#15803d", fontWeight: 700, textDecoration: "underline" }}>
                  Gerenciar conexão →
                </Link>
              </div>
            ) : (
              <div style={{ background: "#fef2f2", border: "1px solid #fee2e2", borderRadius: "var(--radius-sm)", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ position: "relative", display: "flex", height: 8, width: 8 }}>
                    <span style={{ position: "relative", display: "inline-flex", borderRadius: 9999, height: 8, width: 8, backgroundColor: "#ef4444" }} />
                  </span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#b91c1c" }}>Disparador WhatsApp Desconectado</span>
                </div>
                <Link to="/dashboard/configuracoes" style={{ fontSize: "0.75rem", color: "#b91c1c", fontWeight: 700, textDecoration: "underline" }}>
                  Reconectar dispositivo →
                </Link>
              </div>
            )}

            {/* Activity list */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {overdueCharges.length === 0 && upcoming.length === 0 ? (
                <p style={{ fontSize: "0.8rem", color: "var(--fg-muted)", textAlign: "center", padding: "16px 0" }}>
                  Nenhuma ação necessária. 🎉
                </p>
              ) : (
                <>
                  {overdueCharges.slice(0, 3).map((c) => (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem", padding: "8px 0", borderBottom: "1px dashed var(--fg-border)" }}>
                      <div>
                        <strong style={{ color: "var(--fg-color)" }}>{c.users_clients?.name ?? "Cliente"}</strong>
                        <span style={{ color: "var(--fg-light)", fontSize: "0.72rem", display: "block" }}>Venceu há alguns dias</span>
                      </div>
                      <div style={{ textAlign: "right", display: "flex", alignItems: "center", gap: 12 }}>
                        <strong style={{ color: "var(--fg-color)" }}>{fmt(Number(c.amount))}</strong>
                        <button className="btn btn-primary btn-xs" style={{ fontWeight: 700 }}>Cobrar</button>
                      </div>
                    </div>
                  ))}
                  {upcoming.slice(0, 2).map((c) => (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem", padding: "8px 0", borderBottom: "1px dashed var(--fg-border)" }}>
                      <div>
                        <strong style={{ color: "var(--fg-color)" }}>{c.users_clients?.name ?? "Cliente"}</strong>
                        <span style={{ color: "var(--fg-light)", fontSize: "0.72rem", display: "block" }}>
                          Vence {c.due_date ? new Date(c.due_date + "T00:00:00").toLocaleDateString("pt-BR") : ""}
                        </span>
                      </div>
                      <div style={{ textAlign: "right", display: "flex", alignItems: "center", gap: 12 }}>
                        <strong style={{ color: "var(--fg-color)" }}>{fmt(Number(c.amount))}</strong>
                        <button className="btn btn-secondary btn-xs">Lembrete</button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Bar chart — Volume de vendas */}
          <div className="card" style={{ background: "white" }}>
            <span style={{ fontSize: "0.65rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: 8 }}>
              Histórico de Recebimentos
            </span>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>Volume de Vendas</h3>
              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--primary-dark)" }}>
                Total: {fmt(valorRecebido + valorPendente)}
              </span>
            </div>
            <div className="chart-container">
              {chartBars.map((h, i) => (
                <div key={i} className="chart-bar" style={{ height: `${h}%` }} title={`${chartLabels[i]}`} />
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.65rem", color: "var(--fg-light)", marginTop: 6, padding: "0 4px" }}>
              <span>Jan</span>
              <span>Jun</span>
            </div>
          </div>

          {/* Atividade recente */}
          {recent.length > 0 && (
            <div className="card" style={{ background: "white" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--fg-border)", paddingBottom: 12, marginBottom: 12 }}>
                <h3 style={{ fontSize: "0.95rem", fontWeight: 800 }}>Atividade Recente</h3>
                <Link to="/dashboard/clientes" style={{ fontSize: "0.78rem", color: "var(--primary-hover)", fontWeight: 600 }}>
                  Ver todos →
                </Link>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Cliente</th>
                      <th>Valor</th>
                      <th>Status</th>
                      <th>Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((a) => {
                      const clientName = a.users_clients?.name ?? "—";
                      const initials2 = clientName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
                      return (
                        <tr key={a.id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div className="avatar-initials-sm">{initials2}</div>
                              <strong style={{ color: "var(--fg-color)" }}>{clientName}</strong>
                            </div>
                          </td>
                          <td style={{ fontWeight: 700 }}>{fmt(Number(a.amount))}</td>
                          <td><StatusBadge status={a.status} /></td>
                          <td style={{ color: "var(--fg-light)", fontSize: "0.78rem" }}>
                            {new Date(a.created_at).toLocaleDateString("pt-BR")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Column 2: goal + AI preview */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Meta mensal */}
          <div className="card" style={{ background: "white" }}>
            <span style={{ fontSize: "0.65rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: 8 }}>
              Meta Mensal de Recebimentos
            </span>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: 600, marginBottom: 4 }}>
              <span>{paidCharges.length > 0 ? `${Math.round((paidCharges.length / Math.max(charges.length, 1)) * 100)}% Concluído` : "0% Concluído"}</span>
              <span style={{ color: "var(--fg-light)" }}>{fmt(valorRecebido)} / meta</span>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ width: `${totalBase > 0 ? Math.round((valorRecebido / Math.max(totalBase, 1)) * 100) : 0}%` }}
              />
            </div>
          </div>

          {/* Starter usage */}
          {plan === "starter" && (
            <div className="card" style={{ background: "white" }}>
              <span style={{ fontSize: "0.65rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: 8 }}>
                Cobranças este mês (Plano Starter)
              </span>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: 600, marginBottom: 4 }}>
                <span>{starterUsed}/{STARTER_LIMIT} usadas</span>
                <span style={{ color: starterUsed >= STARTER_LIMIT ? "var(--danger-color)" : "var(--fg-light)" }}>
                  {STARTER_LIMIT - starterUsed} restantes
                </span>
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${Math.min(100, (starterUsed / STARTER_LIMIT) * 100)}%`,
                    background: starterUsed >= STARTER_LIMIT ? "var(--danger-color)" : "var(--primary-color)"
                  }}
                />
              </div>
              {starterUsed >= STARTER_LIMIT && (
                <Link to="/planos" className="btn btn-primary btn-sm" style={{ marginTop: 12, width: "100%", fontWeight: 700 }}>
                  Fazer Upgrade
                </Link>
              )}
            </div>
          )}

          {/* AI teaser */}
          <div className="card" style={{ padding: "10px 14px", background: "var(--bg-color)", fontSize: "0.72rem", color: "var(--fg-muted)", display: "flex", alignItems: "center", justifyContent: "space-between", borderStyle: "dashed", borderColor: "var(--panel-border)" }}>
            <span style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6, color: "var(--fg-color)" }}>
              <svg style={{ width: 14, height: 14, color: "var(--primary-color)" }} fill="none" strokeWidth={2} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Insights da AI Recebify
            </span>
            <span>Em breve · Análise conversacional ativa</span>
          </div>
        </div>
      </div>
    </main>
  );
}

export { StatusBadge };
