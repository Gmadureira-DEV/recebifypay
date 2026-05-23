import { Y as reactExports, P as jsxRuntimeExports } from "./server.mjs";
import { D as DashboardHeader } from "./Header-GHrA39F2.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { T as Textarea } from "./textarea-CUmY05_M.mjs";
import { t as toast } from "./router-BzQ9V7MC.mjs";
import { S as Sparkles } from "./sparkles-TQb8a81_.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
import { B as Bot } from "./bot-gsidYK4I.mjs";
import { C as Copy } from "./copy-s-hzDahb.mjs";
import { M as MessageCircle } from "./message-circle-CfuZbd6_.mjs";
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
import "./client-DIw-DLQZ.mjs";
import "./index-CJ84ac7P.mjs";
const __iconNode = [
  [
    "path",
    {
      d: "m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72",
      key: "ul74o6"
    }
  ],
  ["path", { d: "m14 7 3 3", key: "1r5n42" }],
  ["path", { d: "M5 6v4", key: "ilb8ba" }],
  ["path", { d: "M19 14v4", key: "blhpug" }],
  ["path", { d: "M10 2v2", key: "7u0qdc" }],
  ["path", { d: "M7 8H3", key: "zfb6yr" }],
  ["path", { d: "M21 16h-4", key: "1cnmox" }],
  ["path", { d: "M11 3H9", key: "1obp7u" }]
];
const WandSparkles = createLucideIcon("wand-sparkles", __iconNode);
const EXAMPLES = ["Cliente atrasado 3 dias", "Lembrete gentil de vencimento amanhã", "Cliente VIP, sempre pontual", "Segunda tentativa de cobrança após 7 dias"];
function buildMessage(situation) {
  const s = situation.toLowerCase();
  if (s.includes("atras")) {
    return "Olá! 👋 Notei que sua mensalidade está com alguns dias de atraso. Sei que imprevistos acontecem — posso te ajudar com algo? Segue o Pix abaixo para regularizar quando puder. Qualquer dúvida estou por aqui! 💙";
  }
  if (s.includes("lembrete") || s.includes("gentil") || s.includes("vencimento")) {
    return "Oi, tudo bem? 🌷 Passando só pra lembrar carinhosamente que sua mensalidade vence amanhã. Deixei o Pix abaixo pra facilitar. Obrigada pela parceria!";
  }
  if (s.includes("vip") || s.includes("pontual")) {
    return "Olá! Sempre um prazer ter você como cliente. 💎 Sua fatura está disponível e segue o Pix abaixo. Como sempre, obrigado pela confiança e pela pontualidade!";
  }
  if (s.includes("segunda") || s.includes("7 dias")) {
    return "Olá, tudo bem? Estou retomando o contato sobre a mensalidade em aberto. Caso já tenha realizado o pagamento, por favor desconsidere. Senão, segue o Pix abaixo — qualquer dúvida estou à disposição.";
  }
  return "Olá! 👋 Estou enviando essa mensagem com base na situação descrita. Segue o Pix abaixo para pagamento. Qualquer dúvida, é só me chamar por aqui!";
}
function IAPage() {
  const [situation, setSituation] = reactExports.useState("");
  const [result, setResult] = reactExports.useState(null);
  const [generating, setGenerating] = reactExports.useState(false);
  const generate = () => {
    if (!situation.trim()) {
      toast.error("Descreva a situação do cliente primeiro.");
      return;
    }
    setGenerating(true);
    setTimeout(() => {
      setResult(buildMessage(situation));
      setGenerating(false);
    }, 500);
  };
  const copy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result);
    toast.success("Mensagem copiada!");
  };
  const sendWhats = () => {
    if (!result) return;
    const url = `https://wa.me/?text=${encodeURIComponent(result)}`;
    window.open(url, "_blank");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardHeader, { title: "IA de Cobrança", subtitle: "Gere mensagens personalizadas em segundos." }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-5 p-4 sm:p-6 lg:p-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "relative overflow-hidden p-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -right-20 -top-20 h-60 w-60 rounded-full bg-primary/20 blur-3xl" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex items-center gap-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-12 w-12 place-items-center rounded-2xl gradient-primary shadow-glow", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-6 w-6 text-primary-foreground" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold", children: "Cobre com elegância. Sem constrangimento." }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Descreva a situação e gere uma mensagem pronta." })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-5 lg:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-semibold", children: "Descreva a situação do cliente" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Textarea, { value: situation, onChange: (e) => setSituation(e.target.value), rows: 5, placeholder: "Ex: Cliente atrasado 3 dias, primeira vez que atrasa...", className: "mt-3" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 mb-2 text-xs font-medium text-muted-foreground", children: "Exemplos" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: EXAMPLES.map((ex) => /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "outline", className: "cursor-pointer hover:bg-muted", onClick: () => setSituation(ex), children: ex }, ex)) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: generate, disabled: generating, className: "mt-4 w-full gradient-primary text-primary-foreground shadow-soft", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(WandSparkles, { className: "mr-1 h-4 w-4" }),
            generating ? "Gerando..." : "Gerar mensagem"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "p-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-semibold", children: "Resultado" }),
          !result ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 grid place-items-center rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Bot, { className: "mx-auto mb-2 h-8 w-8 opacity-50" }),
            "Sua mensagem aparecerá aqui"
          ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 rounded-xl bg-muted/50 p-4 text-sm leading-relaxed", children: result }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", onClick: copy, className: "flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "mr-1 h-4 w-4" }),
                " Copiar"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: sendWhats, className: "flex-1 bg-[#25D366] text-white hover:bg-[#1ebe5b]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircle, { className: "mr-1 h-4 w-4" }),
                " Enviar WhatsApp"
              ] })
            ] })
          ] })
        ] })
      ] })
    ] })
  ] });
}
export {
  IAPage as component
};
