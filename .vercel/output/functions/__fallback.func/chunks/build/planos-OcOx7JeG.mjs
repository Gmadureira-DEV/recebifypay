import { Y as reactExports, P as jsxRuntimeExports } from "./server.mjs";
import { u as useAuth, b as useNavigate, t as toast } from "./router-BzQ9V7MC.mjs";
import { a as DashboardSidebar, D as DashboardFooter } from "./Footer-DcwVJa25.mjs";
import { D as DashboardHeader } from "./Header-GHrA39F2.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { s as supabase } from "./client-DIw-DLQZ.mjs";
import { S as Sparkles } from "./sparkles-TQb8a81_.mjs";
import { C as CircleCheck } from "./circle-check-BiNEh8dg.mjs";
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
import "./createLucideIcon-BAO7klRr.mjs";
import "./users-CJTeeyF2.mjs";
import "./qr-code-Bkcw1Q81.mjs";
import "./message-circle-CfuZbd6_.mjs";
import "./chart-line-BUqp4fEz.mjs";
import "./credit-card-CeL1Y6rI.mjs";
import "./input-CADBaT65.mjs";
const plans = [{
  id: "starter",
  name: "Starter",
  price: "0",
  desc: "Para começar a automatizar.",
  features: ["Até 30 cobranças/mês", "1 conta WhatsApp", "Pix integrado", "IA básica de cobrança"]
}, {
  id: "pro",
  name: "Pro",
  price: "79",
  desc: "Para negócios em crescimento.",
  highlight: true,
  features: ["Cobranças ilimitadas", "3 contas WhatsApp", "Automações avançadas", "IA premium", "Relatórios completos"]
}, {
  id: "business",
  name: "Business",
  price: "199",
  desc: "Para times e operações maiores.",
  features: ["Tudo do Pro", "Equipe ilimitada", "API completa", "Suporte prioritário", "Gerente dedicado"]
}];
const order = {
  starter: 0,
  pro: 1,
  business: 2
};
function PlanosPage() {
  const {
    user,
    loading,
    profile,
    refreshProfile
  } = useAuth();
  const navigate = useNavigate();
  reactExports.useEffect(() => {
    if (!loading && !user) navigate({
      to: "/login"
    });
  }, [loading, user, navigate]);
  if (loading || !user) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid min-h-screen place-items-center bg-secondary/30", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm text-muted-foreground", children: "Carregando..." }) });
  }
  const current = profile?.plan ?? "starter";
  const handleSelect = async (planId) => {
    if (planId === current) return;
    const {
      error
    } = await supabase.from("profiles").update({
      plan: planId
    }).eq("user_id", user.id);
    if (error) return toast.error("Não foi possível atualizar o plano.");
    await refreshProfile();
    toast.success(`Plano alterado para ${planId.charAt(0).toUpperCase() + planId.slice(1)}!`);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-screen w-full bg-secondary/30", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardSidebar, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: "flex flex-1 min-w-0 flex-col", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "Planos", subtitle: "Escolha o plano ideal para seu negócio." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-4 sm:p-6 lg:p-8", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-5 lg:grid-cols-3", children: plans.map((p) => {
          const isCurrent = p.id === current;
          const isUpgrade = order[p.id] > order[current];
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: `relative flex flex-col p-7 ${isCurrent ? "border-primary shadow-elegant ring-2 ring-primary" : p.highlight ? "border-primary/40 shadow-elegant" : ""}`, children: [
            isCurrent && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { className: "absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary text-primary-foreground gap-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3 w-3" }),
              " Seu plano atual"
            ] }),
            !isCurrent && p.highlight && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: "absolute -top-3 left-1/2 -translate-x-1/2", variant: "secondary", children: "Mais popular" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-lg font-semibold", children: p.name }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: p.desc }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-display text-4xl font-bold", children: [
                "R$ ",
                p.price
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: "/mês" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-6 flex-1 space-y-2.5", children: p.features.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2 text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "mt-0.5 h-4 w-4 flex-shrink-0 text-primary" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: f })
            ] }, f)) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: () => handleSelect(p.id), disabled: isCurrent, className: `mt-7 ${isUpgrade ? "gradient-primary text-primary-foreground" : ""}`, variant: isCurrent ? "outline" : isUpgrade ? "default" : "outline", children: isCurrent ? "Plano atual" : isUpgrade ? "Fazer upgrade" : "Mudar para este plano" })
          ] }, p.id);
        }) }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardFooter, {})
    ] })
  ] });
}
export {
  PlanosPage as component
};
