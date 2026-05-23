import { P as jsxRuntimeExports } from "./server.mjs";
import { D as DashboardHeader, S as Search } from "./Header-GHrA39F2.mjs";
import { A as Avatar, a as AvatarFallback } from "./avatar-DA0g9JCX.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { I as Input } from "./input-CADBaT65.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { S as Send } from "./send-DLHaB8Bp.mjs";
import { B as Bot } from "./bot-gsidYK4I.mjs";
import { C as CheckCheck } from "./check-check-BAHusfzo.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./createLucideIcon-BAO7klRr.mjs";
import "./index-JLSjDno8.mjs";
const conversations = [{
  name: "Maria Silva",
  last: "Acabei de pagar! 🙏",
  time: "14:42",
  unread: 0,
  active: true
}, {
  name: "João Pereira",
  last: "Pode me enviar o Pix?",
  time: "13:20",
  unread: 2
}, {
  name: "Ana Costa",
  last: "Pagamento confirmado ✅",
  time: "12:08"
}, {
  name: "Paulo Mendes",
  last: "Lembrete enviado por automação",
  time: "10:30"
}, {
  name: "Lúcia Souza",
  last: "Obrigada!",
  time: "Ontem"
}, {
  name: "Ricardo Lima",
  last: "Posso pagar amanhã?",
  time: "Ontem",
  unread: 1
}];
function WhatsAppPage() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "WhatsApp", subtitle: "Conversas, automações e histórico em tempo real." }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid h-[calc(100vh-4rem)] grid-cols-1 md:grid-cols-[320px_1fr]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "border-r bg-card", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b p-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Buscar conversa...", className: "pl-9 h-9 bg-muted/50" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-y-auto", children: conversations.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { className: `flex w-full items-center gap-3 border-b p-3 text-left transition-colors hover:bg-muted/40 ${c.active ? "bg-muted/60" : ""}`, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Avatar, { className: "h-10 w-10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AvatarFallback, { className: "gradient-primary text-xs font-bold text-primary-foreground", children: c.name.split(" ").map((n) => n[0]).join("").slice(0, 2) }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm font-semibold", children: c.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] text-muted-foreground", children: c.time })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs text-muted-foreground", children: c.last })
          ] }),
          c.unread ? /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: "h-5 min-w-5 rounded-full px-1.5 text-[10px] gradient-primary text-primary-foreground", children: c.unread }) : null
        ] }, c.name)) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "flex flex-col bg-[#e5ddd5]/30 dark:bg-[#0b141a]/30", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 border-b bg-card p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Avatar, { className: "h-10 w-10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AvatarFallback, { className: "gradient-primary text-xs font-bold text-primary-foreground", children: "MS" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold", children: "Maria Silva" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-primary", children: "online" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-3 overflow-y-auto p-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "rounded-full bg-card px-3 py-1 text-[10px] text-muted-foreground", children: "Hoje" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Msg, { from: "me", auto: true, children: "Olá Maria! 👋 Sua mensalidade vence amanhã (R$ 149,90)." }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Msg, { from: "me", auto: true, children: [
            "Pague em segundos com o Pix abaixo:",
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 grid place-items-center rounded-md bg-card p-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-8 gap-px", children: Array.from({
                length: 64
              }).map((_, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `h-2 w-2 ${Math.random() > 0.5 ? "bg-foreground" : "bg-card"}` }, i)) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-[10px] font-mono", children: "R$ 149,90" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Msg, { from: "them", children: "Acabei de pagar! 🙏" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Msg, { from: "me", auto: true, children: "✅ Pagamento confirmado! Obrigado, Maria. Recibo enviado por e-mail." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t bg-card p-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Digite uma mensagem...", className: "bg-muted/50" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { size: "icon", className: "gradient-primary text-primary-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "h-4 w-4" }) })
        ] }) })
      ] })
    ] })
  ] });
}
function Msg({
  from,
  children,
  auto
}) {
  const me = from === "me";
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `flex ${me ? "justify-end" : "justify-start"}`, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `max-w-[70%] rounded-2xl px-3.5 py-2.5 text-sm shadow-soft ${me ? "bg-[#dcf8c6] text-foreground rounded-br-sm" : "bg-card text-foreground rounded-bl-sm"}`, children: [
    auto && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-1 flex items-center gap-1 text-[10px] text-primary", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Bot, { className: "h-3 w-3" }),
      " Enviada por automação"
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 flex items-center justify-end gap-1 text-[9px] text-foreground/50", children: [
      "14:42 ",
      me && /* @__PURE__ */ jsxRuntimeExports.jsx(CheckCheck, { className: "h-3 w-3 text-primary" })
    ] })
  ] }) });
}
export {
  WhatsAppPage as component
};
