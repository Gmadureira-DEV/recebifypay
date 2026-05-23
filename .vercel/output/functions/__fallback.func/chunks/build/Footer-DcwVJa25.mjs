import { P as jsxRuntimeExports, aa as useRouter } from "./server.mjs";
import { u as useAuth, b as useNavigate, L as Link, t as toast } from "./router-BzQ9V7MC.mjs";
import { L as Logo } from "./Logo-HajnOTxH.mjs";
import { A as Avatar, a as AvatarFallback } from "./avatar-DA0g9JCX.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
import { U as Users } from "./users-CJTeeyF2.mjs";
import { Q as QrCode } from "./qr-code-Bkcw1Q81.mjs";
import { M as MessageCircle } from "./message-circle-CfuZbd6_.mjs";
import { C as ChartLine } from "./chart-line-BUqp4fEz.mjs";
import { S as Sparkles } from "./sparkles-TQb8a81_.mjs";
import { C as CreditCard } from "./credit-card-CeL1Y6rI.mjs";
function useRouterState(opts) {
  const contextRouter = useRouter({ warn: opts?.router === void 0 });
  const router = opts?.router || contextRouter;
  {
    const state = router.stores.__store.get();
    return opts?.select ? opts.select(state) : state;
  }
}
const __iconNode$4 = [
  ["rect", { width: "7", height: "9", x: "3", y: "3", rx: "1", key: "10lvy0" }],
  ["rect", { width: "7", height: "5", x: "14", y: "3", rx: "1", key: "16une8" }],
  ["rect", { width: "7", height: "9", x: "14", y: "12", rx: "1", key: "1hutg5" }],
  ["rect", { width: "7", height: "5", x: "3", y: "16", rx: "1", key: "ldoo1y" }]
];
const LayoutDashboard = createLucideIcon("layout-dashboard", __iconNode$4);
const __iconNode$3 = [
  ["path", { d: "m16 17 5-5-5-5", key: "1bji2h" }],
  ["path", { d: "M21 12H9", key: "dn1m92" }],
  ["path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", key: "1uf3rs" }]
];
const LogOut = createLucideIcon("log-out", __iconNode$3);
const __iconNode$2 = [
  [
    "path",
    { d: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z", key: "q3az6g" }
  ],
  ["path", { d: "M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8", key: "1h4pet" }],
  ["path", { d: "M12 17.5v-11", key: "1jc1ny" }]
];
const Receipt = createLucideIcon("receipt", __iconNode$2);
const __iconNode$1 = [
  [
    "path",
    {
      d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
      key: "1i5ecw"
    }
  ],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
];
const Settings = createLucideIcon("settings", __iconNode$1);
const __iconNode = [
  ["rect", { width: "8", height: "8", x: "3", y: "3", rx: "2", key: "by2w9f" }],
  ["path", { d: "M7 11v4a2 2 0 0 0 2 2h4", key: "xkn7yn" }],
  ["rect", { width: "8", height: "8", x: "13", y: "13", rx: "2", key: "1cgmvn" }]
];
const Workflow = createLucideIcon("workflow", __iconNode);
const items = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/dashboard/clientes", label: "Clientes", icon: Users },
  { to: "/dashboard/cobrancas", label: "Cobranças", icon: Receipt },
  { to: "/dashboard/pix", label: "Pix", icon: QrCode },
  { to: "/dashboard/automacoes", label: "Automações", icon: Workflow },
  { to: "/dashboard/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { to: "/dashboard/financeiro", label: "Financeiro", icon: ChartLine },
  { to: "/dashboard/ia", label: "IA de cobrança", icon: Sparkles, badge: "novo" },
  { to: "/planos", label: "Planos", icon: CreditCard },
  { to: "/dashboard/configuracoes", label: "Configurações", icon: Settings }
];
const planLabels = {
  starter: "Starter",
  pro: "Pro",
  business: "Business"
};
function DashboardSidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const name = profile?.display_name ?? user?.email?.split("@")[0] ?? "Usuário";
  const email = profile?.email ?? user?.email ?? "";
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const plan = profile?.plan ?? "starter";
  const handleLogout = async () => {
    await signOut();
    toast.success("Você saiu da sua conta.");
    navigate({ to: "/login" });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "hidden w-64 shrink-0 flex-col border-r bg-sidebar lg:flex", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-16 items-center border-b px-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Logo, {}) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("nav", { className: "flex-1 space-y-0.5 overflow-y-auto p-3", children: items.map((item) => {
      const active = path === item.to;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Link,
        {
          to: item.to,
          className: `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${active ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-soft" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(item.icon, { className: `h-4 w-4 ${active ? "text-primary" : ""}` }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex-1", children: item.label }),
            item.badge && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "h-5 px-1.5 text-[10px] gradient-primary text-primary-foreground border-0", children: item.badge })
          ]
        },
        item.to
      );
    }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t p-3 space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Link,
        {
          to: "/planos",
          className: "flex items-center justify-between rounded-lg border bg-card px-3 py-2 transition-colors hover:bg-accent",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3.5 w-3.5 text-primary" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: "Seu plano" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { className: "gradient-primary text-primary-foreground border-0 text-[10px]", children: [
              "Plano ",
              planLabels[plan]
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 rounded-lg p-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Avatar, { className: "h-9 w-9", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AvatarFallback, { className: "gradient-primary text-primary-foreground text-xs font-bold", children: initials }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm font-semibold", children: name }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs text-muted-foreground", children: email })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: handleLogout, "aria-label": "Sair", className: "text-muted-foreground hover:text-foreground transition-colors", children: /* @__PURE__ */ jsxRuntimeExports.jsx(LogOut, { className: "h-4 w-4" }) })
      ] })
    ] })
  ] });
}
function DashboardFooter() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("footer", { className: "border-t bg-background/40", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center justify-between gap-2 px-4 py-4 sm:flex-row sm:px-6 lg:px-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: "© 2026 Recebify Pay" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-4 text-xs text-muted-foreground", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/privacidade", className: "hover:text-foreground transition-colors", children: "Privacidade" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/termos", className: "hover:text-foreground transition-colors", children: "Termos" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "mailto:contato@recebifypay.com.br", className: "hover:text-foreground transition-colors", children: "Suporte" })
    ] })
  ] }) });
}
export {
  DashboardFooter as D,
  DashboardSidebar as a
};
