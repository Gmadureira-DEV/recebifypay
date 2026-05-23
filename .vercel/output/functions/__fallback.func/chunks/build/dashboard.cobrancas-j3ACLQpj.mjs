import { Y as reactExports, P as jsxRuntimeExports } from "./server.mjs";
import { D as DashboardHeader } from "./Header-GHrA39F2.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { D as Dialog, e as DialogTrigger, a as DialogContent, c as DialogHeader, d as DialogTitle, b as DialogFooter, T as Table, i as TableHeader, j as TableRow, h as TableHead, f as TableBody, g as TableCell } from "./dialog-BmgcUvB4.mjs";
import { P as Plus } from "./plus-BseYadV5.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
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
import "./Combination-CkFGzoKe.mjs";
import "./x-B3P0MjPf.mjs";
const __iconNode = [
  ["path", { d: "M8 2v4", key: "1cmpym" }],
  ["path", { d: "M16 2v4", key: "4m81vk" }],
  ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2", key: "1hopcy" }],
  ["path", { d: "M3 10h18", key: "8toen8" }]
];
const Calendar = createLucideIcon("calendar", __iconNode);
const MOCK = [{
  id: "1",
  client: "Maria Silva",
  description: "Mensalidade Maio",
  amount: 149.9,
  due: "2026-05-05",
  status: "paid"
}, {
  id: "2",
  client: "João Pereira",
  description: "Plano Básico Maio",
  amount: 79.9,
  due: "2026-05-10",
  status: "overdue"
}, {
  id: "3",
  client: "Ana Costa",
  description: "Personal Trainer Maio",
  amount: 299,
  due: "2026-05-15",
  status: "pending"
}, {
  id: "4",
  client: "Carlos Mendes",
  description: "Mensalidade Maio",
  amount: 149.9,
  due: "2026-05-20",
  status: "sent"
}, {
  id: "5",
  client: "Beatriz Souza",
  description: "Plano Básico Abril",
  amount: 79.9,
  due: "2026-04-08",
  status: "overdue"
}, {
  id: "6",
  client: "Rafael Lima",
  description: "Consultoria Maio",
  amount: 450,
  due: "2026-05-12",
  status: "paid"
}, {
  id: "7",
  client: "Maria Silva",
  description: "Mensalidade Junho",
  amount: 149.9,
  due: "2026-06-05",
  status: "pending"
}];
const STATUS_MAP = {
  paid: {
    label: "Pago",
    className: "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0"
  },
  pending: {
    label: "Pendente",
    className: "bg-amber-500/20 text-amber-700 hover:bg-amber-500/20 border-0"
  },
  overdue: {
    label: "Atrasado",
    className: "bg-destructive/15 text-destructive hover:bg-destructive/15 border-0"
  },
  sent: {
    label: "Enviado",
    className: "bg-blue-500/15 text-blue-700 hover:bg-blue-500/15 border-0"
  }
};
function CobrancasPage() {
  const [filter, setFilter] = reactExports.useState("all");
  const [open, setOpen] = reactExports.useState(false);
  const list = reactExports.useMemo(() => MOCK.filter((c) => filter === "all" || c.status === filter), [filter]);
  const fmt = (v) => `R$ ${v.toFixed(2).replace(".", ",")}`;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "Cobranças", subtitle: "Crie, envie e acompanhe todas as cobranças.", action: /* @__PURE__ */ jsxRuntimeExports.jsxs(Dialog, { open, onOpenChange: setOpen, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { size: "sm", className: "gradient-primary text-primary-foreground shadow-soft", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "mr-1 h-4 w-4" }),
        " Nova cobrança"
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogContent, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(DialogHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { children: "Nova cobrança" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Formulário em construção." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(DialogFooter, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", onClick: () => setOpen(false), children: "Fechar" }) })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-5 p-4 sm:p-6 lg:p-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: [["all", "Todas"], ["paid", "Pagas"], ["pending", "Pendentes"], ["sent", "Enviadas"], ["overdue", "Atrasadas"]].map(([k, l]) => /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: filter === k ? "default" : "outline", className: `cursor-pointer ${filter === k ? "gradient-primary text-primary-foreground border-0" : ""}`, onClick: () => setFilter(k), children: l }, k)) }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Table, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(TableRow, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Cliente" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Descrição" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Valor" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Vencimento" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Status" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableBody, { children: list.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(TableRow, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { colSpan: 5, className: "text-center text-sm text-muted-foreground py-8", children: "Nenhuma cobrança encontrada." }) }) : list.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs(TableRow, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "font-medium", children: c.client }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-muted-foreground", children: c.description }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "font-semibold", children: fmt(c.amount) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-muted-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { className: "h-3 w-3" }),
            (/* @__PURE__ */ new Date(c.due + "T00:00:00")).toLocaleDateString("pt-BR")
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: STATUS_MAP[c.status].className, children: STATUS_MAP[c.status].label }) })
        ] }, c.id)) })
      ] }) }) })
    ] })
  ] });
}
export {
  CobrancasPage as component
};
