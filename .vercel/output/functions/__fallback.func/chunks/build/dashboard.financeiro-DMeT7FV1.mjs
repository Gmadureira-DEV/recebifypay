import { P as jsxRuntimeExports } from "./server.mjs";
import { D as DashboardHeader } from "./Header-GHrA39F2.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { A as ArrowUpRight, T as TrendingUp } from "./trending-up-BnZfKtwP.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./input-CADBaT65.mjs";
import "./button-DpU0FoCo.mjs";
import "./avatar-DA0g9JCX.mjs";
import "./index-JLSjDno8.mjs";
const __iconNode = [
  ["path", { d: "m7 7 10 10", key: "1fmybs" }],
  ["path", { d: "M17 7v10H7", key: "6fjiku" }]
];
const ArrowDownRight = createLucideIcon("arrow-down-right", __iconNode);
const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul"];
const incoming = [12, 18, 22, 28, 35, 42, 48];
const projected = [14, 20, 25, 32, 40, 48, 55];
function FinanceiroPage() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "Financeiro", subtitle: "Visão completa do seu fluxo de caixa." }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-5 p-4 sm:p-6 lg:p-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4", children: [{
        l: "Total recebido",
        v: "R$ 142.380",
        c: "+24%",
        icon: ArrowUpRight,
        ok: true
      }, {
        l: "Entradas (mês)",
        v: "R$ 28.420",
        c: "+12%",
        icon: ArrowUpRight,
        ok: true
      }, {
        l: "Atrasados",
        v: "R$ 1.980",
        c: "3 clientes",
        icon: ArrowDownRight,
        ok: false
      }, {
        l: "Projeção mensal",
        v: "R$ 38.500",
        c: "+35% vs mês passado",
        icon: TrendingUp,
        ok: true
      }].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: s.l }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `grid h-8 w-8 place-items-center rounded-lg ${s.ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(s.icon, { className: "h-4 w-4" }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 font-display text-2xl font-bold", children: s.v }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: `mt-1 text-xs ${s.ok ? "text-primary" : "text-destructive"}`, children: s.c })
      ] }, s.l)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-semibold", children: "Receita vs Projeção" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: "Últimos 7 meses" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3 text-xs", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2.5 w-2.5 rounded gradient-primary" }),
              " Realizado"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2.5 w-2.5 rounded bg-primary/20" }),
              " Projetado"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 flex h-64 items-end gap-3", children: months.map((m, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex w-full items-end gap-1", style: {
            height: "100%"
          }, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 rounded-t-md gradient-primary", style: {
              height: `${incoming[i] / 60 * 100}%`
            } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 rounded-t-md bg-primary/20", style: {
              height: `${projected[i] / 60 * 100}%`
            } })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: m })
        ] }, m)) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 lg:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-semibold", children: "Top clientes" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 space-y-3", children: [{
            n: "Lúcia Souza",
            v: "R$ 1.620"
          }, {
            n: "Maria Silva",
            v: "R$ 1.498"
          }, {
            n: "Ricardo Lima",
            v: "R$ 1.200"
          }, {
            n: "João Pereira",
            v: "R$ 980"
          }].map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium", children: c.n }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold", children: c.v })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full gradient-primary", style: {
              width: `${Math.random() * 50 + 50}%`
            } }) })
          ] }, c.n)) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-semibold", children: "Distribuição por método" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative h-40 w-40 rounded-full", style: {
            background: `conic-gradient(var(--primary) 0 78%, var(--primary-glow) 78% 92%, oklch(0.85 0.02 160) 92% 100%)`
          }, children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-4 rounded-full bg-card grid place-items-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-xl font-bold", children: "98%" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-muted-foreground", children: "Via Pix" })
          ] }) }) }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 space-y-2 text-sm", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Row, { color: "bg-primary", label: "Pix", value: "78%" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Row, { color: "bg-primary-glow", label: "Boleto", value: "14%" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Row, { color: "bg-muted-foreground/30", label: "Cartão", value: "8%" })
          ] })
        ] })
      ] })
    ] })
  ] });
}
function Row({
  color,
  label,
  value
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `h-2.5 w-2.5 rounded ${color}` }),
      " ",
      label
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold", children: value })
  ] });
}
export {
  FinanceiroPage as component
};
