import { P as jsxRuntimeExports } from "./server.mjs";
import { D as DashboardHeader, B as Bell } from "./Header-GHrA39F2.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { T as TriangleAlert, S as Switch } from "./switch-uBOfIQPb.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { P as Plus } from "./plus-BseYadV5.mjs";
import { S as Send } from "./send-DLHaB8Bp.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
import { B as Bot } from "./bot-gsidYK4I.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./input-CADBaT65.mjs";
import "./avatar-DA0g9JCX.mjs";
import "./index-JLSjDno8.mjs";
import "./index-DxxdlSIK.mjs";
import "./router-BzQ9V7MC.mjs";
import "./client-DIw-DLQZ.mjs";
import "./index-CJ84ac7P.mjs";
import "./index-7p1E6y5l.mjs";
const __iconNode = [
  ["path", { d: "m17 2 4 4-4 4", key: "nntrym" }],
  ["path", { d: "M3 11v-1a4 4 0 0 1 4-4h14", key: "84bu3i" }],
  ["path", { d: "m7 22-4-4 4-4", key: "1wqhfi" }],
  ["path", { d: "M21 13v1a4 4 0 0 1-4 4H3", key: "1rx37r" }]
];
const Repeat = createLucideIcon("repeat", __iconNode);
const automations = [{
  icon: Bell,
  title: "Lembrete antes do vencimento",
  desc: "Envia mensagem 1 dia antes do vencimento.",
  active: true,
  runs: "1.247 envios"
}, {
  icon: Send,
  title: "Mensagem no dia do vencimento",
  desc: "Envia cobrança no dia exato com Pix anexo.",
  active: true,
  runs: "892 envios"
}, {
  icon: TriangleAlert,
  title: "Cobrança após atraso",
  desc: "Envia 1 dia, 3 dias e 7 dias após vencer.",
  active: true,
  runs: "184 envios"
}, {
  icon: Repeat,
  title: "Follow-up automático",
  desc: "Mensagem gentil de acompanhamento após 14 dias.",
  active: false,
  runs: "0 envios"
}, {
  icon: Bot,
  title: "Confirmação automática de pagamento",
  desc: "Envia recibo no WhatsApp ao receber Pix.",
  active: true,
  runs: "2.108 envios"
}];
function AutomacoesPage() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "Automações", subtitle: "Configure seu fluxo de cobrança no piloto automático.", action: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { size: "sm", className: "gradient-primary text-primary-foreground shadow-soft", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "mr-1 h-4 w-4" }),
      " Nova automação"
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4 p-4 sm:p-6 lg:p-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 sm:grid-cols-3", children: [{
        l: "Automações ativas",
        v: "4"
      }, {
        l: "Mensagens enviadas",
        v: "4.431"
      }, {
        l: "Taxa de resposta",
        v: "82%"
      }].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: s.l }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 font-display text-2xl font-bold gradient-text", children: s.v })
      ] }, s.l)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: automations.map((a) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "flex items-center gap-4 p-5 transition-all hover:shadow-elegant", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `grid h-11 w-11 place-items-center rounded-xl ${a.active ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(a.icon, { className: "h-5 w-5" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold", children: a.title }),
            a.active && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "text-[10px] bg-primary/10 text-primary", children: "Ativa" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-xs text-muted-foreground", children: a.desc }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-[10px] text-muted-foreground", children: a.runs })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Switch, { defaultChecked: a.active })
      ] }, a.title)) })
    ] })
  ] });
}
export {
  AutomacoesPage as component
};
