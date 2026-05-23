import { P as jsxRuntimeExports } from "./server.mjs";
import { D as DashboardHeader } from "./Header-GHrA39F2.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { I as Input } from "./input-CADBaT65.mjs";
import { L as Label } from "./label-Cf9FdSBS.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { T as Textarea } from "./textarea-CUmY05_M.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { A as Avatar, a as AvatarFallback } from "./avatar-DA0g9JCX.mjs";
import { M as MessageCircle } from "./message-circle-CfuZbd6_.mjs";
import { C as CreditCard } from "./credit-card-CeL1Y6rI.mjs";
import { Q as QrCode } from "./qr-code-Bkcw1Q81.mjs";
import { C as CircleCheck } from "./circle-check-BiNEh8dg.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./createLucideIcon-BAO7klRr.mjs";
import "./index-JLSjDno8.mjs";
function ConfigPage() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "Configurações", subtitle: "Personalize sua conta e integrações." }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-5 p-4 sm:p-6 lg:p-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-base font-semibold", children: "Perfil" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex flex-col gap-5 sm:flex-row sm:items-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Avatar, { className: "h-20 w-20", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AvatarFallback, { className: "gradient-primary text-xl font-bold text-primary-foreground", children: "CM" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid flex-1 gap-3 sm:grid-cols-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Nome" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { defaultValue: "Carlos Mendes" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "E-mail" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { defaultValue: "carlos@studio.com" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Empresa" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { defaultValue: "Studio Norte" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "WhatsApp" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { defaultValue: "(11) 98765-4321" })
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 lg:grid-cols-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationCard, { icon: MessageCircle, title: "WhatsApp", desc: "Conecte seu número via QR Code", connected: true }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationCard, { icon: CreditCard, title: "Gateway de pagamento", desc: "Mercado Pago conectado", connected: true }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(IntegrationCard, { icon: QrCode, title: "Chave Pix", desc: "carlos@studio.com", connected: true })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-base font-semibold", children: "Mensagens automáticas" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground", children: [
          "Use variáveis como ",
          "{nome}",
          ", ",
          "{valor}",
          " e ",
          "{vencimento}",
          "."
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 space-y-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Lembrete antes do vencimento" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Textarea, { rows: 3, defaultValue: "Olá {nome}! 👋 Sua cobrança de {valor} vence em {vencimento}. Pague em segundos com o Pix abaixo:" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Confirmação de pagamento" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Textarea, { rows: 3, defaultValue: "✅ Pagamento de {valor} confirmado! Obrigado, {nome}. Recibo enviado por e-mail." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "gradient-primary text-primary-foreground shadow-soft", children: "Salvar alterações" }) })
        ] })
      ] })
    ] })
  ] });
}
function IntegrationCard({
  icon: Icon,
  title,
  desc,
  connected
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-5 w-5" }) }),
      connected && /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "secondary", className: "gap-1 bg-primary/10 text-primary border-primary/20", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3 w-3" }),
        " Conectado"
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 font-semibold", children: title }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: desc }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", size: "sm", className: "mt-4 w-full", children: "Gerenciar" })
  ] });
}
export {
  ConfigPage as component
};
