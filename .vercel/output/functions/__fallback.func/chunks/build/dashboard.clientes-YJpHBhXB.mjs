import { Y as reactExports, P as jsxRuntimeExports } from "./server.mjs";
import { D as DashboardHeader, S as Search } from "./Header-GHrA39F2.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { I as Input } from "./input-CADBaT65.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { D as Dialog, e as DialogTrigger, a as DialogContent, c as DialogHeader, d as DialogTitle, b as DialogFooter, T as Table, i as TableHeader, j as TableRow, h as TableHead, f as TableBody, g as TableCell } from "./dialog-BmgcUvB4.mjs";
import { P as Plus } from "./plus-BseYadV5.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./avatar-DA0g9JCX.mjs";
import "./index-JLSjDno8.mjs";
import "./createLucideIcon-BAO7klRr.mjs";
import "./index-DxxdlSIK.mjs";
import "./router-BzQ9V7MC.mjs";
import "./client-DIw-DLQZ.mjs";
import "./index-CJ84ac7P.mjs";
import "./Combination-CkFGzoKe.mjs";
import "./x-B3P0MjPf.mjs";
const MOCK = [{
  id: "1",
  name: "Maria Silva",
  phone: "(11) 98765-4321",
  email: "maria@email.com",
  plan: "Mensalidade Premium",
  status: "active",
  nextDue: "2026-06-05"
}, {
  id: "2",
  name: "João Pereira",
  phone: "(21) 99876-5432",
  email: "joao@email.com",
  plan: "Plano Básico",
  status: "overdue",
  nextDue: "2026-05-10"
}, {
  id: "3",
  name: "Ana Costa",
  phone: "(31) 98123-4567",
  email: "ana@email.com",
  plan: "Personal Trainer",
  status: "active",
  nextDue: "2026-06-15"
}, {
  id: "4",
  name: "Carlos Mendes",
  phone: "(41) 99234-5678",
  email: "carlos@email.com",
  plan: "Mensalidade Premium",
  status: "active",
  nextDue: "2026-06-20"
}, {
  id: "5",
  name: "Beatriz Souza",
  phone: "(51) 98345-6789",
  email: "bea@email.com",
  plan: "Plano Básico",
  status: "overdue",
  nextDue: "2026-05-08"
}, {
  id: "6",
  name: "Rafael Lima",
  phone: "(61) 99456-7890",
  email: "rafael@email.com",
  plan: "Consultoria Mensal",
  status: "active",
  nextDue: "2026-06-12"
}];
function ClientesPage() {
  const [search, setSearch] = reactExports.useState("");
  const [filter, setFilter] = reactExports.useState("all");
  const [open, setOpen] = reactExports.useState(false);
  const list = reactExports.useMemo(() => {
    return MOCK.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      if (search.trim() && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [search, filter]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "Clientes", subtitle: `${list.length} ${list.length === 1 ? "cliente" : "clientes"}`, action: /* @__PURE__ */ jsxRuntimeExports.jsxs(Dialog, { open, onOpenChange: setOpen, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTrigger, { asChild: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { size: "sm", className: "gradient-primary text-primary-foreground shadow-soft", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "mr-1 h-4 w-4" }),
        " Novo cliente"
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(DialogContent, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(DialogHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(DialogTitle, { children: "Novo cliente" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Formulário em construção." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(DialogFooter, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", onClick: () => setOpen(false), children: "Fechar" }) })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-5 p-4 sm:p-6 lg:p-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Buscar por nome...", className: "pl-9" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-2", children: [["all", "Todos"], ["active", "Ativos"], ["overdue", "Inadimplentes"]].map(([k, l]) => /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: filter === k ? "default" : "outline", className: `cursor-pointer ${filter === k ? "gradient-primary text-primary-foreground border-0" : ""}`, onClick: () => setFilter(k), children: l }, k)) })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Table, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableHeader, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(TableRow, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Nome" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Telefone" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "E-mail" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Plano" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Status" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableHead, { children: "Próximo vencimento" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(TableBody, { children: list.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(TableRow, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { colSpan: 6, className: "text-center text-sm text-muted-foreground py-8", children: "Nenhum cliente encontrado." }) }) : list.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs(TableRow, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "font-medium", children: c.name }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-muted-foreground", children: c.phone }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-muted-foreground", children: c.email }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { children: c.plan }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { children: c.status === "active" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-0", children: "Ativo" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: "bg-destructive/15 text-destructive hover:bg-destructive/15 border-0", children: "Inadimplente" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TableCell, { className: "text-muted-foreground", children: (/* @__PURE__ */ new Date(c.nextDue + "T00:00:00")).toLocaleDateString("pt-BR") })
        ] }, c.id)) })
      ] }) }) })
    ] })
  ] });
}
export {
  ClientesPage as component
};
