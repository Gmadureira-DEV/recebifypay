import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { PLANS } from "@/lib/plans";
import { Navbar } from "@/components/landing/Navbar";
import { WhatsAppMock } from "@/components/landing/WhatsAppMock";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { trackLead } from "@/lib/pixel";
// Custom FAQ uses useState below — no Radix Accordion needed
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  CreditCard,
  LineChart,
  MessageSquare,
  QrCode,
  Sparkles,
  Star,
  Users,
  Zap,
} from "lucide-react";

export function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-60" />
        <div className="absolute -top-40 left-1/2 -z-0 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:pt-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-8 lg:items-center">
            <div className="animate-fade-up">
              <Badge variant="secondary" className="mb-5 gap-1.5 rounded-full border bg-card px-3 py-1 text-xs">
                <Sparkles className="h-3 w-3 text-primary" />
                Novo · IA de cobrança incluída
              </Badge>
              <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Automatize suas cobranças pelo WhatsApp e{" "}
                <span className="gradient-text">receba no piloto automático.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Gere Pix, envie lembretes inteligentes e confirme pagamentos automaticamente.
                Reduza inadimplência em até <span className="font-semibold text-foreground">73%</span> sem
                cobrar manualmente nunca mais.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="gradient-primary text-primary-foreground shadow-elegant hover:opacity-90"
                  onClick={() => trackLead({ content_name: "Hero CTA Teste Grátis 14 dias" })}
                >
                  <Link to="/cadastro">
                    Teste grátis por 14 dias
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#demo">Ver demonstração</a>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" /> Sem cartão de crédito</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" /> Configuração em 2 min</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" /> Cancele quando quiser</span>
              </div>
            </div>

            <div className="relative animate-fade-up" style={{ animationDelay: "0.15s" }}>
              <div className="absolute -inset-8 -z-10 rounded-full bg-primary/10 blur-3xl" />
              <WhatsAppMock />
              {/* Floating cards */}
              <Card className="absolute -left-4 top-12 hidden w-[200px] animate-float p-3 shadow-elegant sm:block">
                <div className="flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">Pagamento recebido</p>
                    <p className="text-[10px] text-muted-foreground">R$ 149,90 · Pix</p>
                  </div>
                </div>
              </Card>
              <Card className="absolute -right-4 bottom-16 hidden w-[210px] animate-float p-3 shadow-elegant sm:block" style={{ animationDelay: "1s" }}>
                <div className="flex items-center gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-warning/15">
                    <Bot className="h-4 w-4 text-warning-foreground" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">IA gerou mensagem</p>
                    <p className="text-[10px] text-muted-foreground">Tom: gentil e profissional</p>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Logos */}
          <div className="mt-20 border-t pt-10">
            <p className="text-center text-xs uppercase tracking-widest text-muted-foreground">
              Mais de 4.200 negócios brasileiros confiam na Recebify
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 opacity-60">
              {["Estúdio Norte", "Clínica Vita", "Agência Pulse", "MarmitaFit", "Studio Yoga", "Mecânica Bravo"].map((n) => (
                <span key={n} className="font-display text-sm font-semibold text-muted-foreground">{n}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-y bg-card/50">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 gap-px bg-border md:grid-cols-4">
            {[
              { v: "R$ 1,2M+", l: "Processados via Pix" },
              { v: "até 68%", l: "Menos inadimplência" },
              { v: "380+", l: "Negócios ativos" },
              { v: "98%", l: "Confirmações automáticas" },
            ].map((s) => (
              <div key={s.l} className="bg-card p-6 text-center sm:p-8">
                <p className="font-display text-3xl font-bold gradient-text sm:text-4xl">{s.v}</p>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.l}</p>
              </div>
            ))}
          </div>
          <p className="px-4 py-3 text-center text-[11px] text-muted-foreground sm:px-6">
            Dados baseados em média dos usuários ativos nos primeiros 6 meses de operação.
          </p>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="rounded-full">Recursos</Badge>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Tudo que você precisa para receber em dia
          </h2>
          <p className="mt-3 text-muted-foreground">
            Uma plataforma completa que substitui planilhas, mensagens manuais e cobrança constrangedora.
          </p>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Card key={f.title} className="group relative overflow-hidden p-6 transition-all hover:shadow-elegant hover:-translate-y-1">
              <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* DEMO */}
      <section id="demo" className="border-y bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <Badge variant="secondary" className="rounded-full">Demonstração</Badge>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Veja seu dinheiro entrar em tempo real.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Dashboard moderno com visão financeira completa. Saiba exatamente quem deve, quando vence e quanto vai entrar.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "Confirmação automática de Pix em segundos",
                  "Cobranças recorrentes sem complicação",
                  "Relatórios financeiros profissionais",
                  "Mensagens personalizadas com IA",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <Button
                asChild
                size="lg"
                className="mt-8 gradient-primary text-primary-foreground shadow-elegant"
                onClick={() => trackLead({ content_name: "Demo CTA Começar Grátis Agora" })}
              >
                <Link to="/cadastro">Começar grátis agora <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
            </div>
            <DashboardPreview />
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="rounded-full">Depoimentos</Badge>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Quem usa, recomenda.
          </h2>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {testimonials.map((t) => (
            <Card key={t.name} className="flex flex-col p-6">
              <div className="flex gap-0.5 text-warning" aria-label="5 estrelas">
                {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed">"{t.quote}"</p>
              <div className="mt-5 flex items-center gap-3 border-t pt-4">
                <img
                  src={`https://ui-avatars.com/api/?name=${encodeURIComponent(t.name)}&background=random&size=80`}
                  alt={t.name}
                  loading="lazy"
                  className="h-10 w-10 rounded-full"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{t.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{t.role} · {t.city}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Press / media mentions */}
        <div className="mt-16 border-t pt-10">
          <p className="text-center text-xs uppercase tracking-widest text-muted-foreground">
            Destaque em
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 opacity-50">
            {["Pequenas Empresas", "Empreendedor BR", "Finanças na Prática", "Startups Brasil", "PME News"].map((n) => (
              <span key={n} className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {n}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-y bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="rounded-full">Planos</Badge>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Preço justo, escala com você.
            </h2>
            <p className="mt-3 text-muted-foreground">14 dias grátis em todos os planos. Sem cartão de crédito.</p>
          </div>
          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {plans.map((p) => (
              <Card
                key={p.name}
                className={`relative flex flex-col p-7 ${p.highlight ? "border-primary shadow-elegant ring-1 ring-primary/20" : ""}`}
              >
                {p.highlight && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary text-primary-foreground">
                    Mais popular
                  </Badge>
                )}
                <h3 className="font-display text-lg font-semibold">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.desc}</p>
                <div className="mt-5">
                  <span className="font-display text-4xl font-bold">R$ {p.price}</span>
                  <span className="text-sm text-muted-foreground">/mês</span>
                </div>
                <ul className="mt-6 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className={`mt-7 ${p.highlight ? "gradient-primary text-primary-foreground" : ""}`}
                  variant={p.highlight ? "default" : "outline"}
                  onClick={() => trackLead({ content_name: `Pricing Plan Selection - ${p.name}` })}
                >
                  <Link to="/cadastro" search={{ plano: p.slug }}>Começar agora</Link>
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="text-center">
          <Badge variant="secondary" className="rounded-full">FAQ</Badge>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Perguntas frequentes
          </h2>
        </div>
        <FaqList />

      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl gradient-primary p-10 text-center shadow-elegant sm:p-16">
          <div className="absolute inset-0 grid-pattern opacity-20" />
          <div className="relative">
            <h2 className="font-display text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
              Pronto para parar de cobrar manualmente?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-primary-foreground/85">
              Comece grátis hoje. Configure em 2 minutos e veja a primeira cobrança automática rodar em menos de 5.
            </p>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="mt-7 shadow-elegant"
              onClick={() => trackLead({ content_name: "Footer CTA Criar Conta Grátis" })}
            >
              <Link to="/cadastro">Criar conta grátis <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <Logo />
          <p className="text-xs text-muted-foreground">© 2026 Recebify Pay · Todos os direitos reservados</p>
          <div className="flex gap-5 text-xs text-muted-foreground">
            <Link to="/privacidade" className="hover:text-foreground transition-colors">Privacidade</Link>
            <Link to="/termos" className="hover:text-foreground transition-colors">Termos</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  return (
    <Card className="overflow-hidden p-0 shadow-elegant">
      <div className="flex items-center gap-1.5 border-b bg-muted/40 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
        <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-primary/60" />
        <span className="ml-3 text-xs text-muted-foreground">recebify.app/dashboard</span>
      </div>
      <div className="space-y-4 p-5">
        <div className="grid grid-cols-3 gap-3">
          {[
            { l: "Faturamento", v: "R$ 28.4k", c: "+12%" },
            { l: "Pendentes", v: "R$ 4.2k", c: "8 cob." },
            { l: "Recebidos", v: "R$ 24.2k", c: "+18%" },
          ].map((s) => (
            <div key={s.l} className="rounded-lg border bg-card p-3">
              <p className="text-[10px] text-muted-foreground">{s.l}</p>
              <p className="mt-1 font-display text-base font-bold">{s.v}</p>
              <p className="text-[10px] text-primary">{s.c}</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-xs font-semibold">Faturamento · 7 dias</p>
          <div className="mt-3 flex h-24 items-end gap-1.5">
            {[40, 65, 50, 75, 55, 90, 70].map((h, i) => (
              <div key={i} className="flex-1 rounded-t gradient-primary opacity-90" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

const features = [
  { icon: MessageSquare, title: "WhatsApp automático", desc: "Envie cobranças, lembretes e follow-ups direto no WhatsApp do seu cliente." },
  { icon: QrCode, title: "Pix em 1 clique", desc: "Gere QR Code e Pix copia-e-cola automaticamente para cada cobrança." },
  { icon: Zap, title: "Confirmação instantânea", desc: "Pagamento recebido? O cliente é notificado em segundos, sem você fazer nada." },
  { icon: Bot, title: "IA de cobrança", desc: "Mensagens personalizadas, educadas e profissionais geradas por IA." },
  { icon: LineChart, title: "Dashboard financeiro", desc: "Veja faturamento, projeções e inadimplência com gráficos modernos." },
  { icon: Users, title: "Gestão de clientes", desc: "Histórico completo, observações e status de cada cliente em um só lugar." },
];

const testimonials = [
  { name: "Ana Carolina", role: "Personal Trainer", city: "São Paulo, SP", quote: "Reduzi minha inadimplência de 30% para 4% no primeiro mês. Mudou meu negócio." },
  { name: "Rafael Souza", role: "Agência de Marketing", city: "Belo Horizonte, MG", quote: "Não preciso mais cobrar cliente. A Recebify faz tudo com elegância pelo WhatsApp." },
  { name: "Juliana Mendes", role: "Clínica de Estética", city: "Curitiba, PR", quote: "O Pix automático com confirmação no WhatsApp impressiona meus clientes. Parece mágica." },
  { name: "Marcos Oliveira", role: "Studio de Pilates", city: "Campinas, SP", quote: "Em 3 semanas recuperei R$ 2.400 em cobranças que eu tinha desistido. O WhatsApp automático faz milagre." },
];

const plans = PLANS.map(p => ({
  name: p.name.split(" (")[0], // Clean name "Starter" instead of "Starter (Teste Grátis)"
  slug: p.id as "starter" | "pro" | "business",
  price: p.price,
  desc: p.desc,
  features: p.features,
  highlight: p.highlight
}));

const faqs = [
  { q: "Como funciona a integração com o WhatsApp?", a: "Conectamos via WhatsApp Business API. Após criar sua conta, você escaneia um QR Code e sua conta fica vinculada em menos de 1 minuto. As cobranças saem do seu próprio número." },
  { q: "Preciso ter uma conta Pix de empresa?", a: "Não. Qualquer chave Pix funciona: CPF, CNPJ, e-mail ou telefone. Você cadastra sua chave nas configurações e o sistema gera os Pix automaticamente." },
  { q: "A confirmação de pagamento é mesmo automática?", a: "Sim. Assim que o Pix cai na sua conta, o sistema detecta em até 30 segundos e envia a confirmação para o WhatsApp do cliente sem você fazer nada." },
  { q: "Posso cancelar quando quiser?", a: "Sim, sem multa e sem burocracia. Cancele em um clique nas configurações. Você continua com acesso até o fim do período pago." },
  { q: "Meus dados estão seguros?", a: "Sim. Usamos criptografia ponta a ponta, servidores no Brasil e seguimos a LGPD (Lei 13.709/2018). Seus dados financeiros jamais são compartilhados com terceiros." },
];

function FaqList() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mt-10 divide-y border-y">
      {faqs.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={i}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-4 text-left text-base font-semibold transition-colors hover:text-primary"
            >
              <span>{f.q}</span>
              <ChevronDown
                className={`h-4 w-4 flex-shrink-0 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
              />
            </button>
            <div
              className={`grid overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
            >
              <div className="min-h-0">
                <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
