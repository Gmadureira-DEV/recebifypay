import { P as jsxRuntimeExports, Y as reactExports } from "./server.mjs";
import { L as Link } from "./router-BzQ9V7MC.mjs";
import { L as Logo } from "./Logo-HajnOTxH.mjs";
import { B as Button } from "./button-DpU0FoCo.mjs";
import { C as CheckCheck } from "./check-check-BAHusfzo.mjs";
import { C as Check } from "./check-xTszZmCA.mjs";
import { B as Badge } from "./badge-BVYS065l.mjs";
import { C as Card } from "./card-FXloqDQA.mjs";
import { S as Sparkles } from "./sparkles-TQb8a81_.mjs";
import { A as ArrowRight } from "./arrow-right-DlVTpwAH.mjs";
import { C as CircleCheck } from "./circle-check-BiNEh8dg.mjs";
import { B as Bot } from "./bot-gsidYK4I.mjs";
import { c as createLucideIcon } from "./createLucideIcon-BAO7klRr.mjs";
import { Q as QrCode } from "./qr-code-Bkcw1Q81.mjs";
import { Z as Zap } from "./zap-Ctihhpii.mjs";
import { C as ChartLine } from "./chart-line-BUqp4fEz.mjs";
import { U as Users } from "./users-CJTeeyF2.mjs";
import { C as ChevronDown } from "./chevron-down-BXCLXoKk.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./client-DIw-DLQZ.mjs";
import "./index-CJ84ac7P.mjs";
const __iconNode$1 = [
  [
    "path",
    {
      d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",
      key: "18887p"
    }
  ]
];
const MessageSquare = createLucideIcon("message-square", __iconNode$1);
const __iconNode = [
  [
    "path",
    {
      d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
      key: "r04s7s"
    }
  ]
];
const Star = createLucideIcon("star", __iconNode);
function Navbar() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "sticky top-0 z-50 w-full", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "glass border-b", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Logo, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("nav", { className: "hidden items-center gap-8 md:flex", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#features", className: "text-sm text-muted-foreground hover:text-foreground transition-colors", children: "Recursos" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#demo", className: "text-sm text-muted-foreground hover:text-foreground transition-colors", children: "Demonstração" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#pricing", className: "text-sm text-muted-foreground hover:text-foreground transition-colors", children: "Planos" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#faq", className: "text-sm text-muted-foreground hover:text-foreground transition-colors", children: "FAQ" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, variant: "ghost", size: "sm", className: "hidden sm:inline-flex", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/login", children: "Entrar" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "sm", className: "gradient-primary text-primary-foreground shadow-soft hover:opacity-90", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/cadastro", children: "Teste grátis" }) })
    ] })
  ] }) }) });
}
function WhatsAppMock() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto w-full max-w-[320px] rounded-[2.5rem] border-8 border-foreground/90 bg-foreground/90 shadow-elegant", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-foreground" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "overflow-hidden rounded-[1.8rem] bg-[#e5ddd5] dark:bg-[#0b141a]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 bg-[#075e54] px-4 pb-3 pt-8 text-white", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-9 w-9 rounded-full gradient-primary flex items-center justify-center font-bold text-sm", children: "RP" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold", children: "Recebify Pay" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] opacity-80", children: "online agora" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 px-3 py-4 min-h-[380px]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Bubble, { from: "them", delay: "0s", children: "Olá Maria! 👋 Tudo bem? Sua mensalidade do plano Premium vence amanhã (R$ 149,90)." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Bubble, { from: "them", delay: "0.2s", children: [
          "Pague em segundos com o Pix abaixo:",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 grid place-items-center rounded-md bg-white p-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-8 gap-px", children: Array.from({ length: 64 }).map((_, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `h-2 w-2 ${Math.random() > 0.5 ? "bg-foreground" : "bg-white"}` }, i)) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-[10px] font-mono text-foreground", children: "R$ 149,90 · Pix copia e cola" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Bubble, { from: "me", delay: "0.6s", children: "Acabei de pagar! 🙏" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Bubble, { from: "them", delay: "0.9s", children: "✅ Pagamento confirmado! Obrigado, Maria. Recibo enviado por e-mail." })
      ] })
    ] })
  ] });
}
function Bubble({ from, children, delay }) {
  const me = from === "me";
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `flex animate-fade-up ${me ? "justify-end" : "justify-start"}`, style: { animationDelay: delay }, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: `max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed shadow-soft ${me ? "bg-[#dcf8c6] text-foreground rounded-br-sm" : "bg-white text-foreground rounded-bl-sm dark:bg-[#202c33] dark:text-foreground"}`,
      children: [
        children,
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 flex items-center justify-end gap-1 text-[9px] text-foreground/50", children: [
          "12:42 ",
          me && /* @__PURE__ */ jsxRuntimeExports.jsx(CheckCheck, { className: "h-3 w-3 text-primary" }),
          !me && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-3 w-3" })
        ] })
      ]
    }
  ) });
}
function Landing() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-screen bg-background", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Navbar, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "relative overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 grid-pattern opacity-60" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -top-40 left-1/2 -z-0 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:pt-24", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-12 lg:grid-cols-2 lg:gap-8 lg:items-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "animate-fade-up", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { variant: "secondary", className: "mb-5 gap-1.5 rounded-full border bg-card px-3 py-1 text-xs", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3 w-3 text-primary" }),
              "Novo · IA de cobrança incluída"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("h1", { className: "font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl", children: [
              "Automatize suas cobranças pelo WhatsApp e",
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "gradient-text", children: "receba no piloto automático." })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg", children: [
              "Gere Pix, envie lembretes inteligentes e confirme pagamentos automaticamente. Reduza inadimplência em até ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-foreground", children: "73%" }),
              " sem cobrar manualmente nunca mais."
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-8 flex flex-col gap-3 sm:flex-row", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "lg", className: "gradient-primary text-primary-foreground shadow-elegant hover:opacity-90", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/cadastro", children: [
                "Teste grátis por 14 dias",
                /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "ml-1 h-4 w-4" })
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "lg", variant: "outline", children: /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#demo", children: "Ver demonstração" }) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-muted-foreground", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4 text-primary" }),
                " Sem cartão de crédito"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4 text-primary" }),
                " Configuração em 2 min"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4 text-primary" }),
                " Cancele quando quiser"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative animate-fade-up", style: { animationDelay: "0.15s" }, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -inset-8 -z-10 rounded-full bg-primary/10 blur-3xl" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(WhatsAppMock, {}),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "absolute -left-4 top-12 hidden w-[200px] animate-float p-3 shadow-elegant sm:block", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-8 w-8 place-items-center rounded-lg bg-primary/10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4 text-primary" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold", children: "Pagamento recebido" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-muted-foreground", children: "R$ 149,90 · Pix" })
              ] })
            ] }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "absolute -right-4 bottom-16 hidden w-[210px] animate-float p-3 shadow-elegant sm:block", style: { animationDelay: "1s" }, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-8 w-8 place-items-center rounded-lg bg-warning/15", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Bot, { className: "h-4 w-4 text-warning-foreground" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold", children: "IA gerou mensagem" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-muted-foreground", children: "Tom: gentil e profissional" })
              ] })
            ] }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-20 border-t pt-10", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-center text-xs uppercase tracking-widest text-muted-foreground", children: "Mais de 4.200 negócios brasileiros confiam na Recebify" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 opacity-60", children: ["Estúdio Norte", "Clínica Vita", "Agência Pulse", "MarmitaFit", "Studio Yoga", "Mecânica Bravo"].map((n) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-sm font-semibold text-muted-foreground", children: n }, n)) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-y bg-card/50", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 gap-px bg-border md:grid-cols-4", children: [
        { v: "R$ 1,2M+", l: "Processados via Pix" },
        { v: "até 68%", l: "Menos inadimplência" },
        { v: "380+", l: "Negócios ativos" },
        { v: "98%", l: "Confirmações automáticas" }
      ].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-card p-6 text-center sm:p-8", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-3xl font-bold gradient-text sm:text-4xl", children: s.v }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs text-muted-foreground sm:text-sm", children: s.l })
      ] }, s.l)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-4 py-3 text-center text-[11px] text-muted-foreground sm:px-6", children: "Dados baseados em média dos usuários ativos nos primeiros 6 meses de operação." })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { id: "features", className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-2xl text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "rounded-full", children: "Recursos" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl", children: "Tudo que você precisa para receber em dia" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-muted-foreground", children: "Uma plataforma completa que substitui planilhas, mensagens manuais e cobrança constrangedora." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3", children: features.map((f, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "group relative overflow-hidden p-6 transition-all hover:shadow-elegant hover:-translate-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground", children: /* @__PURE__ */ jsxRuntimeExports.jsx(f.icon, { className: "h-5 w-5" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-base font-semibold", children: f.title }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: f.desc })
      ] }, f.title)) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "demo", className: "border-y bg-secondary/40", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-12 lg:grid-cols-2 lg:items-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "rounded-full", children: "Demonstração" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl", children: "Veja seu dinheiro entrar em tempo real." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-muted-foreground", children: "Dashboard moderno com visão financeira completa. Saiba exatamente quem deve, quando vence e quanto vai entrar." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-6 space-y-3", children: [
          "Confirmação automática de Pix em segundos",
          "Cobranças recorrentes sem complicação",
          "Relatórios financeiros profissionais",
          "Mensagens personalizadas com IA"
        ].map((b) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2.5 text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "mt-0.5 h-4 w-4 flex-shrink-0 text-primary" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: b })
        ] }, b)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "lg", className: "mt-8 gradient-primary text-primary-foreground shadow-elegant", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/cadastro", children: [
          "Começar grátis agora ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "ml-1 h-4 w-4" })
        ] }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(DashboardPreview, {})
    ] }) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-2xl text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "rounded-full", children: "Depoimentos" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl", children: "Quem usa, recomenda." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4", children: testimonials.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "flex flex-col p-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-0.5 text-warning", "aria-label": "5 estrelas", children: Array.from({ length: 5 }).map((_, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "h-4 w-4 fill-current" }, i)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-4 flex-1 text-sm leading-relaxed", children: [
          '"',
          t.quote,
          '"'
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex items-center gap-3 border-t pt-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: `https://ui-avatars.com/api/?name=${encodeURIComponent(t.name)}&background=random&size=80`,
              alt: t.name,
              loading: "lazy",
              className: "h-10 w-10 rounded-full"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-sm font-semibold", children: t.name }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "truncate text-xs text-muted-foreground", children: [
              t.role,
              " · ",
              t.city
            ] })
          ] })
        ] })
      ] }, t.name)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-16 border-t pt-10", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-center text-xs uppercase tracking-widest text-muted-foreground", children: "Destaque em" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 opacity-50", children: ["Pequenas Empresas", "Empreendedor BR", "Finanças na Prática", "Startups Brasil", "PME News"].map((n) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground", children: n }, n)) })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "pricing", className: "border-y bg-secondary/40", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-2xl text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "rounded-full", children: "Planos" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl", children: "Preço justo, escala com você." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-muted-foreground", children: "14 dias grátis em todos os planos. Sem cartão de crédito." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-14 grid gap-5 lg:grid-cols-3", children: plans.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Card,
        {
          className: `relative flex flex-col p-7 ${p.highlight ? "border-primary shadow-elegant ring-1 ring-primary/20" : ""}`,
          children: [
            p.highlight && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { className: "absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary text-primary-foreground", children: "Mais popular" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-lg font-semibold", children: p.name }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: p.desc }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-display text-4xl font-bold", children: [
                "R$ ",
                p.price
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: "/mês" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-6 space-y-2.5", children: p.features.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2 text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "mt-0.5 h-4 w-4 flex-shrink-0 text-primary" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: f })
            ] }, f)) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              Button,
              {
                asChild: true,
                className: `mt-7 ${p.highlight ? "gradient-primary text-primary-foreground" : ""}`,
                variant: p.highlight ? "default" : "outline",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/cadastro", search: { plano: p.slug }, children: "Começar agora" })
              }
            )
          ]
        },
        p.name
      )) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { id: "faq", className: "mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-28", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { variant: "secondary", className: "rounded-full", children: "FAQ" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl", children: "Perguntas frequentes" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(FaqList, {})
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "mx-auto max-w-7xl px-4 pb-20 sm:px-6", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative overflow-hidden rounded-3xl gradient-primary p-10 text-center shadow-elegant sm:p-16", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 grid-pattern opacity-20" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl", children: "Pronto para parar de cobrar manualmente?" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mx-auto mt-3 max-w-xl text-primary-foreground/85", children: "Comece grátis hoje. Configure em 2 minutos e veja a primeira cobrança automática rodar em menos de 5." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { asChild: true, size: "lg", variant: "secondary", className: "mt-7 shadow-elegant", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/cadastro", children: [
          "Criar conta grátis ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "ml-1 h-4 w-4" })
        ] }) })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("footer", { className: "border-t", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Logo, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: "© 2026 Recebify Pay · Todos os direitos reservados" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-5 text-xs text-muted-foreground", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/privacidade", className: "hover:text-foreground transition-colors", children: "Privacidade" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/termos", className: "hover:text-foreground transition-colors", children: "Termos" })
      ] })
    ] }) })
  ] });
}
function DashboardPreview() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "overflow-hidden p-0 shadow-elegant", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 border-b bg-muted/40 px-4 py-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2.5 w-2.5 rounded-full bg-destructive/60" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2.5 w-2.5 rounded-full bg-warning/70" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-2.5 w-2.5 rounded-full bg-primary/60" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-3 text-xs text-muted-foreground", children: "recebify.app/dashboard" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4 p-5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-3", children: [
        { l: "Faturamento", v: "R$ 28.4k", c: "+12%" },
        { l: "Pendentes", v: "R$ 4.2k", c: "8 cob." },
        { l: "Recebidos", v: "R$ 24.2k", c: "+18%" }
      ].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg border bg-card p-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-muted-foreground", children: s.l }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 font-display text-base font-bold", children: s.v }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-primary", children: s.c })
      ] }, s.l)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg border bg-card p-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold", children: "Faturamento · 7 dias" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 flex h-24 items-end gap-1.5", children: [40, 65, 50, 75, 55, 90, 70].map((h, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 rounded-t gradient-primary opacity-90", style: { height: `${h}%` } }, i)) })
      ] })
    ] })
  ] });
}
const features = [
  { icon: MessageSquare, title: "WhatsApp automático", desc: "Envie cobranças, lembretes e follow-ups direto no WhatsApp do seu cliente." },
  { icon: QrCode, title: "Pix em 1 clique", desc: "Gere QR Code e Pix copia-e-cola automaticamente para cada cobrança." },
  { icon: Zap, title: "Confirmação instantânea", desc: "Pagamento recebido? O cliente é notificado em segundos, sem você fazer nada." },
  { icon: Bot, title: "IA de cobrança", desc: "Mensagens personalizadas, educadas e profissionais geradas por IA." },
  { icon: ChartLine, title: "Dashboard financeiro", desc: "Veja faturamento, projeções e inadimplência com gráficos modernos." },
  { icon: Users, title: "Gestão de clientes", desc: "Histórico completo, observações e status de cada cliente em um só lugar." }
];
const testimonials = [
  { name: "Ana Carolina", role: "Personal Trainer", city: "São Paulo, SP", quote: "Reduzi minha inadimplência de 30% para 4% no primeiro mês. Mudou meu negócio." },
  { name: "Rafael Souza", role: "Agência de Marketing", city: "Belo Horizonte, MG", quote: "Não preciso mais cobrar cliente. A Recebify faz tudo com elegância pelo WhatsApp." },
  { name: "Juliana Mendes", role: "Clínica de Estética", city: "Curitiba, PR", quote: "O Pix automático com confirmação no WhatsApp impressiona meus clientes. Parece mágica." },
  { name: "Marcos Oliveira", role: "Studio de Pilates", city: "Campinas, SP", quote: "Em 3 semanas recuperei R$ 2.400 em cobranças que eu tinha desistido. O WhatsApp automático faz milagre." }
];
const plans = [
  {
    name: "Starter",
    slug: "starter",
    price: "0",
    desc: "Para começar a automatizar.",
    features: ["Até 30 cobranças/mês", "1 conta WhatsApp", "Pix integrado", "IA básica de cobrança"]
  },
  {
    name: "Pro",
    slug: "pro",
    price: "79",
    desc: "Para negócios em crescimento.",
    highlight: true,
    features: ["Cobranças ilimitadas", "3 contas WhatsApp", "Automações avançadas", "IA premium", "Relatórios completos"]
  },
  {
    name: "Business",
    slug: "business",
    price: "199",
    desc: "Para times e operações maiores.",
    features: ["Tudo do Pro", "Equipe ilimitada", "API completa", "Suporte prioritário", "Gerente dedicado"]
  }
];
const faqs = [
  { q: "Como funciona a integração com o WhatsApp?", a: "Conectamos via WhatsApp Business API. Após criar sua conta, você escaneia um QR Code e sua conta fica vinculada em menos de 1 minuto. As cobranças saem do seu próprio número." },
  { q: "Preciso ter uma conta Pix de empresa?", a: "Não. Qualquer chave Pix funciona: CPF, CNPJ, e-mail ou telefone. Você cadastra sua chave nas configurações e o sistema gera os Pix automaticamente." },
  { q: "A confirmação de pagamento é mesmo automática?", a: "Sim. Assim que o Pix cai na sua conta, o sistema detecta em até 30 segundos e envia a confirmação para o WhatsApp do cliente sem você fazer nada." },
  { q: "Posso cancelar quando quiser?", a: "Sim, sem multa e sem burocracia. Cancele em um clique nas configurações. Você continua com acesso até o fim do período pago." },
  { q: "Meus dados estão seguros?", a: "Sim. Usamos criptografia ponta a ponta, servidores no Brasil e seguimos a LGPD (Lei 13.709/2018). Seus dados financeiros jamais são compartilhados com terceiros." }
];
function FaqList() {
  const [open, setOpen] = reactExports.useState(0);
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-10 divide-y border-y", children: faqs.map((f, i) => {
    const isOpen = open === i;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => setOpen(isOpen ? null : i),
          "aria-expanded": isOpen,
          className: "flex w-full items-center justify-between gap-4 py-4 text-left text-base font-semibold transition-colors hover:text-primary",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: f.q }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              ChevronDown,
              {
                className: `h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`
              }
            )
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: `grid overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`,
          children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "pb-4 text-sm leading-relaxed text-muted-foreground", children: f.a }) })
        }
      )
    ] }, i);
  }) });
}
const SplitComponent = Landing;
export {
  SplitComponent as component
};
