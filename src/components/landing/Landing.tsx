import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Navbar } from "@/components/landing/Navbar";
import { WhatsAppMock } from "@/components/landing/WhatsAppMock";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { trackLead } from "@/lib/pixel";
import { PLANS } from "@/lib/plans";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  MessageSquare,
  QrCode,
  Sparkles,
  Star,
  Users,
  Zap,
  TrendingDown,
  ShieldCheck,
  ChevronDown,
  FileCheck,
  Smartphone,
  Info,
  AlertTriangle,
  FileText,
  Mail,
  Instagram,
  Facebook,
  MessageCircle
} from "lucide-react";

export function Landing() {
  const [activeStep, setActiveStep] = useState(0);
  const [showStickyCta, setShowStickyCta] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const pricingEl = document.getElementById("pricing");
      
      let isPastPricing = false;
      if (pricingEl) {
        const rect = pricingEl.getBoundingClientRect();
        // pricingEl enters viewport when its top is <= window.innerHeight
        isPastPricing = rect.top <= window.innerHeight;
      }
      
      setShowStickyCta(scrollY > 300 && !isPastPricing);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const steps = [
    {
      title: "Passo 1: Conectar o WhatsApp",
      desc: "Leva menos de 1 minuto. Escaneie o QR Code com o celular, exatamente como faria para usar o WhatsApp Web. Suas cobranças saem direto do seu próprio número.",
      badge: "Configuração Rápida",
      visual: (
        <Card className="w-full max-w-[340px] border border-border bg-card p-6 shadow-elegant animate-fade-up">
          <div className="flex items-center justify-between border-b pb-4 mb-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-500 animate-pulse" />
              <span className="text-xs font-bold text-foreground">Conexão de Canal</span>
            </div>
            <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold">Passo 1</span>
          </div>
          <div className="flex flex-col items-center justify-center py-3">
            <p className="text-[11px] font-bold text-muted-foreground uppercase mb-3 text-center">Escaneie o QR Code no Painel</p>
            <div className="p-3 border rounded-xl bg-white dark:bg-zinc-900 relative">
              <QrCode className="h-32 w-32 text-zinc-800 dark:text-zinc-200 opacity-60" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="bg-primary text-white text-[10px] font-bold px-3 py-1.5 rounded-full shadow-soft">
                  Escaneie com o Celular
                </span>
              </div>
            </div>
            <p className="mt-4 text-[10px] text-zinc-500 text-center">Conexão criptografada ponta a ponta segura</p>
          </div>
        </Card>
      )
    },
    {
      title: "Passo 2: Criar cobrança",
      desc: "Preencha o valor, a data de vencimento e o nome do seu cliente em um formulário simplificado de 3 campos no celular ou computador. Sem burocracia.",
      badge: "Formulário Simples",
      visual: (
        <Card className="w-full max-w-[340px] border border-border bg-card p-6 shadow-elegant animate-fade-up">
          <div className="flex items-center justify-between border-b pb-4 mb-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              <span className="text-xs font-bold text-foreground">Nova Cobrança</span>
            </div>
            <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-semibold">Passo 2</span>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Nome do Cliente</label>
              <input type="text" disabled value="Carlos Eduardo (Cliente)" className="w-full text-xs px-3 py-2 border rounded-lg bg-secondary/50 border-border text-foreground font-medium" />
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Valor do Serviço</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-muted-foreground font-semibold">R$</span>
                <input type="text" disabled value="150,00" className="w-full text-xs pl-8 pr-3 py-2 border rounded-lg bg-secondary/50 border-border text-foreground font-bold" />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Vencimento da Fatura</label>
              <input type="text" disabled value="Amanhã" className="w-full text-xs px-3 py-2 border rounded-lg bg-secondary/50 border-border text-foreground font-medium" />
            </div>
            <Button disabled className="w-full mt-2 py-2.5 text-xs font-bold rounded-lg gradient-primary text-primary-foreground flex items-center justify-center gap-1.5 shadow-elegant">
              Gerar Cobrança Pix <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>
      )
    },
    {
      title: "Passo 3: Envio automático no WhatsApp",
      desc: "Seu cliente recebe uma mensagem personalizada e profissional contendo a descrição do serviço, o Pix copia-e-cola e o link do recibo. Tudo sem atrito.",
      badge: "Cobrança Sem Constrangimento",
      visual: (
        <Card className="w-full max-w-[340px] border border-border overflow-hidden shadow-elegant animate-fade-up">
          <div className="flex items-center gap-2 bg-[#075e54] px-4 py-3 text-white">
            <div className="h-7 w-7 rounded-full bg-white/20 flex items-center justify-center font-bold text-[10px]">RP</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">Recebify Pay</p>
              <p className="text-[9px] opacity-80">online agora</p>
            </div>
          </div>
          <div className="p-4 bg-[#e5ddd5] dark:bg-[#0b141a] space-y-3 min-h-[220px] flex flex-col justify-end">
            <div className="bg-white dark:bg-[#202c33] rounded-2xl rounded-tl-none p-3 text-xs leading-relaxed max-w-[85%] self-start text-foreground shadow-soft">
              Olá Carlos! 👋 O lembrete do seu serviço de R$ 150,00 vence amanhã.
              Para facilitar, pague pelo link abaixo ou copie o Pix:
              <div className="mt-2 p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[10px] text-primary font-medium truncate">
                recebify.app/c/cobranca_38a9e
              </div>
            </div>
            <div className="bg-[#dcf8c6] dark:bg-[#005c4b] rounded-2xl rounded-tr-none p-3 text-xs leading-relaxed max-w-[85%] self-end text-foreground shadow-soft">
              Opa! Acabei de pagar aqui pelo Pix. 👍
            </div>
          </div>
        </Card>
      )
    },
    {
      title: "Passo 4: Pagamento confirmado e recibo emitido",
      desc: "Assim que o cliente paga, o sistema reconhece a transação em 30 segundos, envia o recibo em PDF no WhatsApp dele e notifica você. Dinheiro 100% livre na sua conta.",
      badge: "Pix Direto & Sem Taxa",
      visual: (
        <Card className="w-full max-w-[340px] border border-border bg-card p-6 shadow-elegant animate-fade-up">
          <div className="flex items-center justify-between border-b pb-4 mb-3">
            <span className="text-xs font-bold text-foreground">Comprovante de Serviço</span>
            <span className="text-[9px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold">Pago via Pix</span>
          </div>
          <div className="flex items-center gap-3 p-3.5 border rounded-xl bg-secondary/20 mb-4">
            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileCheck className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-foreground truncate">Recibo_Carlos_Eduardo.pdf</p>
              <p className="text-[10px] text-muted-foreground truncate">R$ 150,00 · Confirmado automaticamente</p>
            </div>
          </div>
          <div className="rounded-xl p-3 bg-zinc-50 dark:bg-zinc-900 border border-dashed flex items-center justify-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
            <p className="text-[10px] font-bold text-primary">Repassado integralmente para o seu Pix</p>
          </div>
        </Card>
      )
    }
  ];

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased selection:bg-primary/30">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pb-28 lg:pt-20">
        {/* Background Gradients */}
        <div className="absolute inset-0 grid-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-1/4 left-1/2 -z-10 h-[480px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[130px]" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8 lg:items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-7 flex flex-col text-left animate-fade-up">
              <Badge variant="secondary" className="self-start mb-6 gap-1.5 rounded-full border bg-card px-3.5 py-1 text-xs font-semibold shadow-soft">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Acesso Antecipado · Vagas Abertas
              </Badge>
              
              <h1 className="font-display text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl text-foreground">
                Automatize cobranças no WhatsApp <span className="gradient-text font-black">sem constrangimento</span>.
              </h1>
              
              <p className="mt-4 text-lg font-bold text-zinc-700 dark:text-zinc-300 leading-snug">
                Para eletricistas, diaristas, personal trainers, designers e qualquer autônomo que quer receber em dia — sem constrangimento, sem planilha.
              </p>
              
              <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-500 dark:text-zinc-400 sm:text-lg">
                Envie lembretes gentis e profissionais. Facilite o pagamento via Pix e gere recibos automáticos, sem retenção de saldo pela plataforma.
              </p>
              
              {/* CTAs */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="gradient-primary text-primary-foreground shadow-elegant hover:scale-[1.01] active:scale-[0.99] transition-transform duration-150 px-8 py-6 text-base font-bold"
                  onClick={() => trackLead({ content_name: "Hero CTA Teste Grátis 14 dias" })}
                >
                  <Link to="/cadastro">
                    Começar grátis agora
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="px-6 py-6 text-base font-semibold border-zinc-200 dark:border-zinc-800 hover:bg-secondary/40">
                  <a href="#como-funciona">Ver demonstração</a>
                </Button>
              </div>
              
              {/* Value Badges */}
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-primary shrink-0" /> 14 dias grátis
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-primary shrink-0" /> Sem cartão
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-primary shrink-0" /> Cancele quando quiser
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-primary shrink-0" /> Sem CNPJ / Qualquer chave Pix
                </span>
              </div>
            </div>

            {/* Right Mockup Preview */}
            <div className="lg:col-span-5 relative animate-fade-up" style={{ animationDelay: "0.1s" }}>
              <div className="absolute -inset-4 -z-10 rounded-full bg-primary/5 blur-3xl" />
              <WhatsAppMock />
              
              {/* Floating elements */}
              <Card className="absolute -left-6 top-16 hidden w-[210px] animate-float p-3 shadow-elegant border border-border bg-card sm:flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">Pagamento Recebido</p>
                  <p className="text-[10px] text-muted-foreground truncate">O Pix vai direto pro seu banco</p>
                </div>
              </Card>
              
              <Card className="absolute -right-6 bottom-16 hidden w-[210px] animate-float p-3 shadow-elegant border border-border bg-card sm:flex items-center gap-3" style={{ animationDelay: "1s" }}>
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-warning/10 text-warning shrink-0">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">Lembrete Automático</p>
                  <p className="text-[10px] text-muted-foreground truncate">Sem precisar telefonar</p>
                </div>
              </Card>
            </div>

          </div>
        </div>
      </section>

      {/* METRICS & BETA ROADMAP (Social Proof Clean Replacement) */}
      <section className="border-y border-border bg-secondary/20 relative">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border text-center">
            
            <div className="flex flex-col items-center justify-center p-4">
              <span className="text-xs font-bold text-primary bg-primary/10 rounded-full px-3 py-1 mb-2">Foco no Profissional</span>
              <p className="font-display text-xl sm:text-2xl font-black text-foreground">Ideal para Autônomos & MEI</p>
              <p className="mt-1.5 text-xs text-muted-foreground max-w-xs">
                Acesso exclusivo para profissionais independentes estruturarem suas cobranças.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center p-4">
              <span className="text-xs font-bold text-primary bg-primary/10 rounded-full px-3 py-1 mb-2">Sem Retenção</span>
              <p className="font-display text-xl sm:text-2xl font-black text-foreground">Dinheiro 100% Seu</p>
              <p className="mt-1.5 text-xs text-muted-foreground max-w-xs">
                O pagamento vai direto para sua conta via Pix, sem retenção de saldo pela plataforma.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center p-4">
              <span className="text-xs font-bold text-primary bg-primary/10 rounded-full px-3 py-1 mb-2">Sem Perder Tempo</span>
              <p className="font-display text-xl sm:text-2xl font-black text-foreground">Configuração em 2 Minutos</p>
              <p className="mt-1.5 text-xs text-muted-foreground max-w-xs">
                Escaneie o QR code, conecte seu número e deixe o sistema organizar seus pagamentos.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* THE COMPARISON BRIDGE (O Jeito Constrangedor vs O Jeito Profissional) */}
      <section className="py-20 bg-card border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center mb-14">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs font-semibold">Comparação Prática</Badge>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
              Como você quer lidar com seus recebimentos?
            </h2>
            <p className="mt-3 text-muted-foreground text-sm sm:text-base">
              Cobrar pelo seu trabalho não deve parecer um favor. É o seu sustento.
            </p>
          </div>
          
          <div className="grid gap-8 md:grid-cols-2 max-w-5xl mx-auto items-stretch">
            {/* O Jeito Constrangedor */}
            <Card className="p-8 border border-red-500/20 bg-red-500/5 shadow-soft relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="absolute top-0 right-0 transform translate-x-2 -translate-y-2 opacity-[0.03]">
                  <TrendingDown className="h-40 w-40 text-red-500" />
                </div>
                <h3 className="font-display text-lg font-bold text-red-500 flex items-center gap-2 mb-6">
                  <span className="inline-block w-2 h-2 rounded-full bg-red-500" />
                  O jeito constrangedor (Sem o sistema)
                </h3>
                <ul className="space-y-4">
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-red-500 text-lg leading-none font-bold">✕</span>
                    <div>
                      <p className="font-bold">Pedir desculpas por cobrar</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Ficar digitando mensagens longas tentando justificar o motivo de pedir seu próprio dinheiro.</p>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-red-500 text-lg leading-none font-bold">✕</span>
                    <div>
                      <p className="font-bold">O calvário do extrato</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Ficar abrindo o aplicativo do banco toda hora para checar se o Pix caiu antes de confirmar o serviço.</p>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-red-500 text-lg leading-none font-bold">✕</span>
                    <div>
                      <p className="font-bold">Perder faturamento por esquecimento</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Esquecer de cobrar no dia da prestação do serviço e deixar o valor pendente cair no esquecimento do cliente.</p>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-red-500 text-lg leading-none font-bold">✕</span>
                    <div>
                      <p className="font-bold">Enviar dados desorganizados</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Digitar chaves Pix soltas no chat, sem profissionalismo, sem datas de vencimento ou emissão de recibos.</p>
                    </div>
                  </li>
                </ul>
              </div>
            </Card>

            {/* O Jeito Profissional */}
            <Card className="p-8 border border-primary/30 bg-primary/5 shadow-elegant relative overflow-hidden ring-1 ring-primary/10 flex flex-col justify-between">
              <div>
                <div className="absolute top-0 right-0 transform translate-x-2 -translate-y-2 opacity-[0.03]">
                  <CheckCircle2 className="h-40 w-40 text-primary" />
                </div>
                <h3 className="font-display text-lg font-bold text-primary flex items-center gap-2 mb-6">
                  <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
                  O jeito profissional (Com Recebify Pay)
                </h3>
                <ul className="space-y-4">
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-primary text-lg leading-none font-bold">✓</span>
                    <div>
                      <p className="font-bold text-foreground">Zero constrangimento</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Um robô profissional envia as mensagens de forma impessoal e amigável por você.</p>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-primary text-lg leading-none font-bold">✓</span>
                    <div>
                      <p className="font-bold text-foreground">Conciliação 100% automática</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Seja notificado no WhatsApp na hora exata em que o Pix do cliente for processado, sem consultar o extrato.</p>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-primary text-lg leading-none font-bold">✓</span>
                    <div>
                      <p className="font-bold text-foreground">Cobranças sistemáticas</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Deixe que o sistema lembre seus clientes de forma automatizada no dia correto, mantendo o faturamento em dia.</p>
                    </div>
                  </li>
                  <li className="flex gap-3 items-start text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                    <span className="text-primary text-lg leading-none font-bold">✓</span>
                    <div>
                      <p className="font-bold text-foreground">Imagem de marca premium</p>
                      <p className="text-xs text-muted-foreground mt-0.5">O cliente recebe um portal limpo para copiar o Pix, e um recibo digital em PDF com status "Confirmado" após pagar.</p>
                    </div>
                  </li>
                </ul>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* INTERACTIVE LOSS CALCULATOR (Foco em ROI e Perda Real) */}
      <LostRevenueCalculator />

      {/* INTERACTIVE DEMONSTRATION (4 Passos Fáceis) */}
      <section id="como-funciona" className="relative py-20 sm:py-28 bg-card border-t border-border scroll-mt-16">
        <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-[120px]" />
        
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-8 lg:items-center">
            
            {/* Left Steps selectors */}
            <div className="lg:col-span-6 space-y-6">
              <Badge variant="secondary" className="rounded-full bg-primary/10 text-primary border-primary/20 px-3 py-1 text-xs font-semibold">
                Demonstração Prática
              </Badge>
              <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
                Receba em dia com um processo em 4 passos.
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                Toda a jornada foi otimizada para ser extremamente direta, garantindo que você gaste tempo com o seu serviço, e não com burocracias.
              </p>

              {/* Steps Controls */}
              <div className="space-y-3 mt-8">
                {steps.map((s, idx) => {
                  const isSelected = activeStep === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex gap-4 ${
                        isSelected
                          ? "bg-secondary/40 border-primary/50 shadow-elegant"
                          : "bg-transparent border-transparent hover:bg-secondary/20"
                      }`}
                    >
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                        isSelected
                          ? "gradient-primary text-primary-foreground"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                      }`}>
                        {idx + 1}
                      </div>
                      <div className="min-w-0">
                        <h3 className={`font-display text-sm font-bold truncate ${isSelected ? "text-foreground" : "text-zinc-600 dark:text-zinc-400"}`}>
                          {s.title}
                        </h3>
                        {isSelected && (
                          <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed animate-fade-up">
                            {s.desc}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Interactive Preview */}
            <div className="lg:col-span-6 flex items-center justify-center relative min-h-[380px]">
              <div className="absolute -inset-10 -z-10 rounded-full bg-primary/5 blur-3xl opacity-70" />
              {steps[activeStep].visual}
            </div>

          </div>
        </div>
      </section>

      {/* CORE BENEFITS (Focado em Resultados do Profissional) */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28 border-t border-border scroll-mt-16">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs font-semibold">Benefícios Práticos</Badge>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
            O fim da inadimplência e das faturas esquecidas
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Eliminamos os processos manuais para que você possa focar no que faz melhor.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: TrendingDown,
              title: "Diga adeus à vergonha de cobrar",
              desc: "Evite mensagens desconfortáveis no WhatsApp. O robô faz os lembretes sistemáticos e gentis por você, mantendo sua relação comercial amigável."
            },
            {
              icon: FileCheck,
              title: "Faturas e recibos em PDF profissional",
              desc: "Aumente seu profissionalismo enviando faturas com design premium. O cliente tem acesso a um link de pagamento e recebe um recibo digital após quitar."
            },
            {
              icon: ShieldCheck,
              title: "Monitore faturas pendentes em um clique",
              desc: "Pare de caçar transações no extrato bancário. Tenha um painel visual limpo no seu celular mostrando quem está em dia e quem está pendente."
            },
            {
              icon: Clock,
              title: "Organização financeira simples",
              desc: "Esqueça anotações espalhadas ou papéis rasgados. Veja suas previsões de faturamento mensais e controle sua agenda com precisão."
            },
            {
              icon: Zap,
              title: "Envio automatizado de lembretes",
              desc: "Configure lembretes antes do vencimento e receba na hora. A inteligência de cobrança cuida de notificar o cliente na data acordada."
            },
            {
              icon: Users,
              title: "Ficha de histórico de clientes",
              desc: "Consulte o histórico de pagamentos e atendimentos de cada cliente sempre que precisar renegociar ou fechar novos pacotes de serviços."
            }
          ].map((benefit, i) => (
            <Card key={i} className="group relative overflow-hidden p-6 border border-border bg-card transition-all duration-300 hover:shadow-elegant hover:-translate-y-1">
              <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <benefit.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-foreground">{benefit.title}</h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">{benefit.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* SOCIAL PROOF (Profissionais Reais / Early Adopters) */}
      <section className="border-t border-border bg-secondary/10">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs font-semibold">Acesso Antecipado</Badge>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
              Profissionais que já automatizaram cobranças
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
              Veja a opinião de prestadores de serviço e MEIs que estão participando do nosso acesso antecipado.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: "Ana Carolina",
                role: "Personal Trainer",
                city: "São Paulo, SP",
                quote: "Antes eu perdia tempo conferindo Pix no extrato e tinha vergonha de lembrar meus alunos do vencimento. A Recebify resolveu isso. Eles pagam sem reclamações."
              },
              {
                name: "Rafael Souza",
                role: "Designer Freelancer",
                city: "Belo Horizonte, MG",
                quote: "Para mim o principal é a imagem profissional. Os clientes elogiam as faturas em PDF e o fluxo Pix. Sem precisar ter conta jurídica para cobrar sério."
              },
              {
                name: "Juliana Mendes",
                role: "Fisioterapeuta",
                city: "Curitiba, PR",
                quote: "Muitos pacientes simplesmente esqueciam. Com os lembretes automáticos agendados no WhatsApp, recebo quase tudo em dia e não preciso ficar telefonando."
              },
              {
                name: "Marcos Oliveira",
                role: "Eletricista Autônomo",
                city: "Campinas, SP",
                quote: "Recuperei valores de serviços antigos que eu já considerava perdidos. Os lembretes são gentis e o cliente paga na mesma hora direto pro meu Pix."
              }
            ].map((t, idx) => (
              <Card key={idx} className="flex flex-col p-6 border border-border bg-card shadow-soft hover:shadow-elegant transition-shadow duration-200">
                <div className="flex gap-0.5 text-amber-500 mb-4" aria-label="5 estrelas">
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                </div>
                <p className="flex-1 text-xs sm:text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">"{t.quote}"</p>
                <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
                  <div className="h-9 w-9 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-xs shrink-0 select-none">
                    {getInitials(t.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-foreground">{t.name}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{t.role} · {t.city}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING (Reenquadramento de Preço e ROI) */}
      <section id="pricing" className="border-t border-border bg-secondary/20 scroll-mt-16">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs font-semibold">Investimento</Badge>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
              Um plano que se paga na primeira fatura
            </h2>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
              O plano Pro custa menos de **R$ 2,70 por dia**. Se o sistema recuperar apenas uma cobrança atrasada por mês, você já está no lucro.
            </p>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-3 max-w-5xl mx-auto items-stretch">
            {plans.map((p) => {
              const isPro = p.slug === "pro";
              return (
                <Card
                  key={p.name}
                  className={`relative flex flex-col p-8 transition-all duration-300 border ${
                    isPro
                      ? "bg-zinc-950 text-white dark:bg-zinc-950 border-primary ring-2 ring-primary/20 shadow-glow scale-105 z-10"
                      : "bg-card text-foreground border-border shadow-soft hover:shadow-elegant"
                  }`}
                >
                  {isPro && (
                    <Badge className="absolute -top-3.5 left-1/2 -translate-x-1/2 gradient-primary text-primary-foreground font-bold px-3 py-1 border-0 shadow-soft">
                      Melhor Custo-Benefício
                    </Badge>
                  )}
                  
                  <div className="mb-5">
                    <h3 className={`font-display text-lg font-bold ${isPro ? "text-white" : "text-foreground"}`}>
                      {p.name}
                    </h3>
                    <p className={`mt-1.5 text-xs ${isPro ? "text-zinc-400" : "text-muted-foreground"}`}>
                      {p.desc}
                    </p>
                  </div>
                  
                  <div className="my-2 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold tracking-tight">R$ {p.price}</span>
                    <span className={`text-xs font-medium ${isPro ? "text-zinc-400" : "text-muted-foreground"}`}>/mês</span>
                  </div>

                  {isPro && (
                    <>
                      <p className="text-[10px] text-primary font-bold mt-1">Custa menos de R$ 2,70 por dia</p>
                      <p className="text-[10px] sm:text-xs text-primary mt-1">🔒 Vagas beta abertas · Preço travado para early adopters</p>
                    </>
                  )}

                  <hr className={`my-6 border-t ${isPro ? "border-zinc-800" : "border-border"}`} />
                  
                  <ul className="space-y-3 flex-1 mb-8">
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm">
                        <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 flex-shrink-0 text-primary" />
                        <span className={isPro ? "text-zinc-200" : "text-zinc-700 dark:text-zinc-300"}>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    asChild
                    className={`w-full py-6 font-bold shadow-soft transition-all duration-150 ${
                      isPro
                        ? "gradient-primary text-primary-foreground hover:scale-[1.01]"
                        : "bg-transparent border border-border text-foreground hover:bg-secondary/40"
                    }`}
                    variant={isPro ? "default" : "outline"}
                    onClick={() => trackLead({ content_name: `Pricing Plan Selection - ${p.name}` })}
                  >
                    <Link to="/cadastro" search={{ plano: p.slug }}>
                      Começar com {p.name}
                    </Link>
                  </Button>
                </Card>
              );
            })}
          </div>

        </div>
      </section>

      {/* FAQ (Modern Accordion com tratamento de objeções reais) */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-28 scroll-mt-16">
        <div className="text-center mb-12">
          <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs font-semibold">Dúvidas Frequentes</Badge>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground">
            Perguntas Frequentes
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Respondemos suas dúvidas mais importantes de forma honesta e transparente.
          </p>
        </div>
        
        <FaqList />
      </section>

      {/* FINAL CTA SECTION */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl gradient-primary p-10 text-center shadow-elegant sm:p-16">
          <div className="absolute inset-0 grid-pattern opacity-10 pointer-events-none" />
          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-primary-foreground sm:text-4xl">
              Pronto para parar de cobrar manualmente?
            </h2>
            <p className="mt-4 text-sm sm:text-base text-primary-foreground/90 leading-relaxed">
              Configure em 2 minutos. Comece o teste gratuito de 14 dias sem cartão e veja como o profissionalismo aumenta seus pagamentos em dia.
            </p>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="mt-8 font-bold shadow-elegant hover:scale-[1.01] transition-transform duration-150 px-8 py-6 text-base"
              onClick={() => trackLead({ content_name: "Footer CTA Criar Conta Grátis" })}
            >
              <Link to="/cadastro">
                Quero parar de perder dinheiro — Começar grátis
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-8 md:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-col items-center md:items-start gap-2">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg gradient-primary flex items-center justify-center font-bold text-xs text-white">RP</div>
              <span className="font-display font-bold text-sm tracking-tight">Recebify<span className="text-primary">Pay</span></span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">© 2026 Recebify Pay · Todos os direitos reservados</p>
          </div>
          
          <div className="flex flex-wrap justify-center items-center gap-6 text-xs text-muted-foreground font-medium">
            <Link to="/privacidade" className="hover:text-foreground transition-colors">Privacidade</Link>
            <Link to="/termos" className="hover:text-foreground transition-colors">Termos</Link>
            
            <span className="text-border hidden md:inline">|</span>
            
            <button
              onClick={() => {
                window.location.href = "mailto:" + ["recebifypay.contato", "gmail.com"].join("@");
              }}
              className="hover:text-foreground transition-colors flex items-center gap-1.5 text-xs text-muted-foreground font-medium bg-transparent border-0 p-0 outline-none cursor-pointer"
              title="Fale Conosco"
            >
              <Mail className="h-4 w-4 text-primary" />
              <span>Fale Conosco</span>
            </button>
            
            <a
              href="https://wa.me/5575988499476"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors flex items-center gap-1.5 text-emerald-600 dark:text-emerald-500 font-semibold"
              title="WhatsApp Oficial"
            >
              <MessageCircle className="h-4 w-4" />
              <span>+55 75 98849-9476</span>
            </a>

            <div className="flex items-center gap-3">
              <a
                href="https://www.instagram.com/recebifypay/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors p-1 hover:bg-secondary rounded"
                title="Instagram Oficial"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61590954541615"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors p-1 hover:bg-secondary rounded"
                title="Facebook Oficial"
              >
                <Facebook className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
        
        {/* JSON-LD Structured Data for SEO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Recebify Pay",
              "url": "https://recebifypay.site",
              "logo": "https://recebifypay.site/favicon.svg",
              "contactPoint": [
                {
                  "@type": "ContactPoint",
                  "telephone": "+55-75-98849-9476",
                  "contactType": "customer service",
                  "areaServed": "BR",
                  "availableLanguage": "Portuguese"
                }
              ],
              "sameAs": [
                "https://www.instagram.com/recebifypay/",
                "https://www.facebook.com/profile.php?id=61590954541615"
              ]
            })
          }}
        />
      </footer>

      {showStickyCta && (
        <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-background/80 backdrop-blur-md border-t border-border sm:hidden animate-fade-up">
          <Button
            asChild
            className="w-full py-6 font-bold shadow-elegant gradient-primary text-primary-foreground text-sm"
          >
            <Link to="/cadastro">
              Criar conta grátis · 14 dias sem cartão
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function LostRevenueCalculator() {
  const [ticketMedio, setTicketMedio] = useState(150);
  const [atrasados, setAtrasados] = useState(3);

  const perdaMensal = ticketMedio * atrasados;
  const perdaAnual = perdaMensal * 12;
  const planoProAnual = 79 * 12;
  const roiAnosPro = (perdaAnual / planoProAnual).toFixed(1);

  return (
    <section className="py-20 bg-secondary/10 border-y border-border">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Card className="p-8 border border-border shadow-elegant bg-gradient-to-b from-card to-secondary/20 relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-[80px]" />
          
          <div className="text-center max-w-2xl mx-auto mb-10">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs font-semibold bg-red-500/10 text-red-500 border-red-500/20">
              Simulador Financeiro
            </Badge>
            <h2 className="mt-4 font-display text-2xl sm:text-3xl font-extrabold text-foreground">
              Calcule quanto custa a inadimplência no seu negócio
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
              A falta de cobrança sistemática e os esquecimentos drenam o faturamento de quem trabalha por conta própria.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 items-center">
            {/* Controles */}
            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs sm:text-sm font-bold text-foreground">Valor médio do seu serviço</label>
                  <span className="text-sm font-extrabold text-primary">R$ {ticketMedio}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="1000"
                  step="50"
                  value={ticketMedio}
                  onChange={(e) => setTicketMedio(Number(e.target.value))}
                  className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                  <span>R$ 50</span>
                  <span>R$ 1.000</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs sm:text-sm font-bold text-foreground font-semibold">Clientes que atrasam ou esquecem por mês</label>
                  <span className="text-sm font-extrabold text-primary">{atrasados} {atrasados === 1 ? "cliente" : "clientes"}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="20"
                  step="1"
                  value={atrasados}
                  onChange={(e) => setAtrasados(Number(e.target.value))}
                  className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                  <span>1 cliente</span>
                  <span>20 clientes</span>
                </div>
              </div>
            </div>

            {/* Resultado & ROI */}
            <div className="p-6 rounded-2xl border border-red-500/10 bg-red-500/5 text-center flex flex-col justify-between h-full min-h-[220px]">
              <div>
                <p className="text-xs font-bold text-red-500 uppercase tracking-wider">Perda anual estimada</p>
                <p className="text-3xl sm:text-4xl font-black text-red-600 dark:text-red-500 mt-2">
                  R$ {perdaAnual.toLocaleString("pt-BR")}
                </p>
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                  Esse é o dinheiro que você trabalhou para conquistar, mas que fica pendente ou perdido por atrasos.
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-red-500/10">
                <p className="text-xs font-medium text-foreground">
                  Essa perda equivale a <span className="font-extrabold text-primary">{roiAnosPro} anos</span> do plano Pro da Recebify Pay.
                </p>
                <Button
                  asChild
                  className="w-full mt-4 gradient-primary text-white font-bold py-5 shadow-elegant"
                  onClick={() => trackLead({ content_name: "Calculator CTA Parar de Perder Dinheiro" })}
                >
                  <Link to="/cadastro">
                    Parar de Perder Dinheiro
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

const faqs = [
  {
    icon: Info,
    q: "O Recebify Pay funciona para MEI e profissionais sem CNPJ?",
    a: "Sim! A plataforma foi pensada para simplificar a vida do prestador de serviço independente. Funciona perfeitamente com chaves Pix de pessoa física (CPF, E-mail ou Telefone). Não exige CNPJ nem conta PJ empresarial para ser utilizado."
  },
  {
    icon: ShieldCheck,
    q: "O pagamento passa pela conta da Recebify Pay?",
    a: "Não! O pagamento vai direto para sua conta via Pix, sem retenção de saldo pela plataforma. Cadastre a sua chave Pix atual no nosso painel. O cliente paga o Pix copia-e-cola e o valor é creditado imediatamente no seu banco sem qualquer intermediação."
  },
  {
    icon: Smartphone,
    q: "E se meu cliente não pagar mesmo com o lembrete?",
    a: "O Recebify Pay ajuda a prevenir atrasos enviando lembretes automáticos e gentis antes e no vencimento da fatura. Caso o cliente ainda não pague, você tem controle total para prorrogar o prazo, enviar uma notificação manual ou pausar os lembretes. Além disso, respeitamos limites estritos de envio para manter a comunicação profissional e amigável com seu cliente."
  },
  {
    icon: Clock,
    q: "Como conecto meu número de WhatsApp?",
    a: "É simples e leva menos de 1 minuto. Você entra no painel, escaneia o QR Code gerado com a câmera do seu celular (do mesmo jeito que conecta o WhatsApp Web) e o robô está ativo para enviar as mensagens de cobrança."
  },
  {
    icon: FileText,
    q: "Preciso cadastrar cartão de crédito para fazer o teste?",
    a: "Não. O teste de 14 dias é totalmente gratuito e livre. Você cria sua conta preenchendo apenas nome e e-mail. Caso deseje continuar após os 14 dias, escolhe um plano. Se não quiser, não cobramos nada."
  },
  {
    icon: CheckCircle2,
    q: "Posso cancelar minha conta a qualquer momento?",
    a: "Sim. O cancelamento pode ser feito a qualquer momento diretamente pelo painel de controle, em um clique, sem multas, períodos de fidelidade contratual ou qualquer burocracia."
  }
];

function FaqList() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mt-8 divide-y divide-border border-y border-border">
      {faqs.map((f, i) => {
        const isOpen = open === i;
        const FaqIcon = f.icon;
        return (
          <div key={i} className="py-2.5">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-4 text-left font-bold text-sm sm:text-base text-foreground transition-colors hover:text-primary group"
            >
              <div className="flex items-center gap-3">
                <div className={`p-1.5 rounded-lg shrink-0 ${isOpen ? "bg-primary/10 text-primary" : "bg-secondary/40 text-muted-foreground group-hover:text-primary transition-colors"}`}>
                  <FaqIcon className="h-4.5 w-4.5" />
                </div>
                <span>{f.q}</span>
              </div>
              <ChevronDown
                className={`h-4.5 w-4.5 flex-shrink-0 text-muted-foreground transition-transform duration-300 ${isOpen ? "rotate-180 text-primary" : ""}`}
              />
            </button>
            <div
              className={`grid overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
            >
              <div className="min-h-0">
                <p className="pl-11 pb-4 text-xs sm:text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const plans = PLANS.map(p => ({
  name: p.name.split(" (")[0], // Clean name "Starter" instead of "Starter (Teste Grátis)"
  slug: p.id as "starter" | "pro" | "business",
  price: p.price,
  desc: p.desc,
  features: p.features,
  highlight: p.highlight
}));
