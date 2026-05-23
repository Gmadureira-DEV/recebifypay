import { Y as reactExports, P as jsxRuntimeExports, O as Outlet } from "./server.mjs";
import { u as useAuth, b as useNavigate } from "./router-BzQ9V7MC.mjs";
import { a as DashboardSidebar, D as DashboardFooter } from "./Footer-DcwVJa25.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
import { X } from "./x-B3P0MjPf.mjs";
import { s as supabase } from "./client-DIw-DLQZ.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./index-CJ84ac7P.mjs";
import "./Logo-HajnOTxH.mjs";
import "./avatar-DA0g9JCX.mjs";
import "./index-JLSjDno8.mjs";
import "./badge-BVYS065l.mjs";
import "./users-CJTeeyF2.mjs";
import "./qr-code-Bkcw1Q81.mjs";
import "./message-circle-CfuZbd6_.mjs";
import "./chart-line-BUqp4fEz.mjs";
import "./sparkles-TQb8a81_.mjs";
import "./credit-card-CeL1Y6rI.mjs";
const __iconNode = [
  [
    "path",
    {
      d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
      key: "1nclc0"
    }
  ],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
];
const Eye = createLucideIcon("eye", __iconNode);
function SimulationBanner() {
  const [userName, setUserName] = reactExports.useState(null);
  const navigate = useNavigate();
  reactExports.useEffect(() => {
    const sync = () => {
      const name = localStorage.getItem("admin_view_user_name");
      setUserName(name);
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  if (!userName) return null;
  const exit = () => {
    localStorage.removeItem("admin_view_user_id");
    localStorage.removeItem("admin_view_user_name");
    setUserName(null);
    navigate({ to: "/admin" });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "sticky top-0 z-50 flex items-center justify-between gap-3 bg-orange-500 px-4 py-2 text-sm text-white shadow", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "h-4 w-4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
        "⚠️ Visualizando como ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: userName }),
        " — Você é o administrador"
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { size: "sm", variant: "ghost", onClick: exit, className: "h-7 text-white hover:bg-orange-600", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-3.5 w-3.5 mr-1" }),
      " Sair da simulação"
    ] })
  ] });
}
function DashboardLayout() {
  const {
    user,
    loading
  } = useAuth();
  const navigate = useNavigate();
  reactExports.useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({
        to: "/login"
      });
      return;
    }
    supabase.from("profiles").select("onboarded").eq("user_id", user.id).maybeSingle().then(({
      data
    }) => {
      if (data && data.onboarded === false) navigate({
        to: "/onboarding"
      });
    });
  }, [loading, user, navigate]);
  if (loading || !user) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid min-h-screen place-items-center bg-secondary/30", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm text-muted-foreground", children: "Carregando..." }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-screen w-full bg-secondary/30", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardSidebar, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: "flex flex-1 min-w-0 flex-col", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(SimulationBanner, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Outlet, {}) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardFooter, {})
    ] })
  ] });
}
export {
  DashboardLayout as component
};
