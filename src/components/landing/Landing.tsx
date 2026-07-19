import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { Navbar } from "@/components/landing/Navbar";
import { trackLead, trackCustom } from "@/lib/pixel";
import { PLANS } from "@/lib/plans";
import {
  Star,
  ChevronDown,
  Mail,
  Instagram,
  Facebook,
  MessageCircle,
} from "lucide-react";

export function Landing() {
  const [activeStep, setActiveStep] = useState(0);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isLargeDesktop, setIsLargeDesktop] = useState(false);

  useEffect(() => {
    setIsDesktop(window.innerWidth >= 768);
    setIsLargeDesktop(window.innerWidth >= 1024);
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
      setIsLargeDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Scroll handler for mobile sticky CTA
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const pricingEl = document.getElementById("planos");
      
      let isPastPricing = false;
      if (pricingEl) {
        const rect = pricingEl.getBoundingClientRect();
        isPastPricing = rect.top <= window.innerHeight;
      }
      
      setShowStickyCta(scrollY > 300 && !isPastPricing);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Intersection Observers for entry animations
  const [mockupVisible, setMockupVisible] = useState(false);
  const [animatedRevenue, setAnimatedRevenue] = useState(0);
  const [animatedPercent, setAnimatedPercent] = useState(0);

  const [staggerVisible, setStaggerVisible] = useState(false);
  const [timelineVisible, setTimelineVisible] = useState(false);
  const [featuresVisible, setFeaturesVisible] = useState(false);
  const [plansVisible, setPlansVisible] = useState(false);

  useEffect(() => {
    const mockupEl = document.getElementById("scroll-mockup");
    if (mockupEl) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setMockupVisible(true);
              
              // Numerical count-up animation
              let startTimestamp: number | null = null;
              const duration = 1200;
              const step = (timestamp: number) => {
                if (!startTimestamp) startTimestamp = timestamp;
                const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                const easeProgress = progress * (2 - progress); // easeOutQuad
                setAnimatedRevenue(easeProgress * 4250);
                setAnimatedPercent(easeProgress * 12.4);
                if (progress < 1) {
                  window.requestAnimationFrame(step);
                }
              };
              window.requestAnimationFrame(step);
              observer.unobserve(mockupEl);
            }
          });
        },
        { threshold: 0.15 }
      );
      observer.observe(mockupEl);
    }

    const benefitsEl = document.getElementById("beneficios-stagger");
    if (benefitsEl) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setStaggerVisible(true);
              observer.unobserve(benefitsEl);
            }
          });
        },
        { threshold: 0.1 }
      );
      observer.observe(benefitsEl);
    }

    const timelineEl = document.getElementById("timeline-box");
    if (timelineEl) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setTimelineVisible(true);
              observer.unobserve(timelineEl);
            }
          });
        },
        { threshold: 0.2 }
      );
      observer.observe(timelineEl);
    }

    const featuresEl = document.getElementById("recursos-stagger");
    if (featuresEl) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setFeaturesVisible(true);
              observer.unobserve(featuresEl);
            }
          });
        },
        { threshold: 0.1 }
      );
      observer.observe(featuresEl);
    }

    const plansEl = document.getElementById("landing-plans-grid");
    if (plansEl) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setPlansVisible(true);
              observer.unobserve(plansEl);
            }
          });
        },
        { threshold: 0.1 }
      );
      observer.observe(plansEl);
    }
  }, []);

  // Loss Calculator state and fluid animation
  const [ticketMedio, setTicketMedio] = useState(150);
  const [atrasados, setAtrasados] = useState(3);
  const targetLoss = ticketMedio * atrasados * 12;
  const [animatedLoss, setAnimatedLoss] = useState(targetLoss);

  useEffect(() => {
    let active = true;
    let startTimestamp: number | null = null;
    const startValue = animatedLoss;
    const change = targetLoss - startValue;
    const duration = 350; // 350ms interpolation

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const ease = progress * (2 - progress); // easeOutQuad
      if (active) {
        setAnimatedLoss(startValue + change * ease);
      }
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
    return () => {
      active = false;
    };
  }, [targetLoss]);

  const proYearly = 79 * 12;
  const proYears = (animatedLoss / proYearly).toFixed(1);

  // FAQ Accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: "O Recebify Pay funciona para quem não tem CNPJ?",
      a: "Sim! A ferramenta foi desenvolvida para ajudar profissionais independentes e autônomos. Você pode vincular chaves Pix associadas ao seu CPF ou chaves aleatórias sem problemas."
    },
    {
      q: "O dinheiro passa pelo Recebify Pay antes de cair na conta?",
      a: "Não! O pagamento do seu cliente via Pix vai direto e integralmente para a conta bancária da sua chave Pix cadastrada. Nós apenas facilitamos e automatizamos a cobrança e o envio dos recibos."
    },
    {
      q: "Como funciona o envio do recibo?",
      a: "Assim que o pagamento do Pix é confirmado, o Recebify Pay gera um documento em PDF padronizado com as informações da transação e envia diretamente no WhatsApp do cliente pelo seu número conectado."
    },
    {
      q: "O que fazer se o QR Code do WhatsApp não conectar?",
      a: "Se a leitura do QR Code falhar ou desconectar, basta gerar um novo código no painel em segundos para reconectar o aparelho. Toda a fila de mensagens pendentes será sincronizada."
    },
    {
      q: "Posso cancelar minha assinatura quando quiser?",
      a: "Sim, você pode cancelar a assinatura diretamente pelo painel administrativo em um clique. Não há fidelidade, multa de cancelamento ou qualquer burocracia."
    },
    {
      q: "Meus dados e os dados dos meus clientes estão seguros (LGPD)?",
      a: "Com certeza. Nossos sistemas operam de acordo com as diretrizes da LGPD, transmitindo todas as informações de forma criptografada para total segurança jurídica e financeira."
    },
    {
      q: "Qual a diferença entre o Recebify Pay e planilhas de controle manual?",
      a: "As planilhas exigem que você lembre ativamente de cobrar o cliente, conferir o extrato do banco e emitir o recibo. O Recebify Pay faz todo esse trabalho no piloto automático."
    }
  ];

  // Clean plans mapping
  const plansList = PLANS.map((p) => ({
    name: p.name.split(" (")[0], // Clean "Starter" instead of "Starter (Teste Grátis)"
    slug: p.id as "starter" | "pro" | "business",
    price: p.price,
    desc: p.desc,
    features: p.features,
    highlight: p.highlight
  }));

  return (
    <div className="landing-theme bg-background text-foreground antialiased selection:bg-primary/30 min-h-screen">
      <div className="bg-grid"></div>
      <div className="bg-glow-green" style={{ opacity: 0.7 }}></div>

      <Navbar />

      {/* HERO SECTION */}
      <section style={{ padding: "100px 0 60px", textAlign: "center", position: "relative" }}>
        <div className="container" style={{ maxWidth: "900px", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {/* Trial Badge */}
          <div
            className="badge animate-hero-1"
            style={{
              background: "var(--primary-light)",
              color: "var(--primary-dark)",
              borderColor: "var(--primary-border)",
              marginBottom: "24px",
              padding: "6px 14px"
            }}
          >
            <svg
              style={{ width: "14px", height: "14px", color: "var(--primary-color)" }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
              />
            </svg>
            Sem cartão de crédito · 14 dias grátis
          </div>

          {/* Headline */}
          <h1 className="animate-hero-2" style={{ fontSize: "3rem", lineHeight: "1.1", marginBottom: "24px", maxWidth: "800px", fontWeight: 800 }}>
            Crie cobranças e envie lembretes automáticos no WhatsApp <span style={{ background: "linear-gradient(to right, #047857, #10b981)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>sem constrangimento</span>.
          </h1>

          {/* Support Text */}
          <p className="animate-hero-3" style={{ fontSize: "1.15rem", maxWidth: "680px", lineHeight: "1.6", color: "var(--fg-muted)", marginBottom: "36px" }}>
            Esqueça a cobrança manual. O Recebify Pay dispara lembretes amigáveis via WhatsApp e gera recibos em PDF assim que o Pix cai direto na sua conta bancária.
          </p>

          {/* Center CTAs */}
          <div className="animate-hero-3" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", marginBottom: "40px", width: "100%" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "center", width: "100%" }}>
              <Link
                to="/cadastro"
                onClick={() => trackLead({ content_name: "Hero CTA Teste Grátis 14 dias" })}
                className="btn btn-primary btn-lg btn-shine"
                style={{ boxShadow: "0 4px 20px rgba(16, 185, 129, 0.25)" }}
              >
                Iniciar teste grátis
                <svg style={{ width: "18px", height: "18px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
              <a href="#como-funciona" className="btn btn-secondary btn-lg">
                Como funciona
              </a>
            </div>
            <span style={{ fontSize: "0.8rem", color: "var(--fg-light)" }}>Sem cartão de crédito • 14 dias grátis</span>
          </div>

          {/* Trust Indicators */}
          <div
            className="animate-fade-up delay-3"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "24px",
              justifyContent: "center",
              paddingTop: "16px",
              borderTop: "1px solid var(--panel-border)",
              width: "100%",
              maxWidth: "600px"
            }}
          >
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--fg-light)", display: "flex", alignItems: "center", gap: "6px" }}>
              <svg style={{ width: "16px", height: "16px", color: "var(--primary-color)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              Dados Protegidos
            </span>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--fg-light)", display: "flex", alignItems: "center", gap: "6px" }}>
              <svg style={{ width: "16px", height: "16px", color: "var(--primary-color)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
              Sem intermediadores
            </span>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--fg-light)", display: "flex", alignItems: "center", gap: "6px" }}>
              <svg style={{ width: "16px", height: "16px", color: "var(--primary-color)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
              Pix direto na sua conta
            </span>
          </div>
        </div>
      </section>

      {/* DASHBOARD MOCKUP SECTION */}
      <section style={{ padding: "0 0 100px", textAlign: "center", overflow: "hidden" }}>
        <div className="container" style={{ maxWidth: "980px" }}>
          <div className={`scroll-mockup ${mockupVisible ? "visible" : ""}`} id="scroll-mockup">
            <div className="card mockup-inner" style={{ padding: 0, backgroundColor: "white", borderColor: "rgba(16,185,129,0.18)", overflow: "hidden", boxShadow: "var(--shadow-lg)" }}>
              {/* Browser Header Chrome */}
              <div style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid var(--panel-border)", padding: "12px 20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#ef4444" }}></div>
                <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#f59e0b" }}></div>
                <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#10b981" }}></div>
                <div style={{ backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "4px", fontSize: "0.68rem", color: "var(--fg-light)", padding: "2px 30px", margin: "0 auto", textAlign: "center", width: "280px", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                  recebify.pay/dashboard
                </div>
              </div>
              {/* Simulated Light Mode Dashboard Content */}
              <div style={{ padding: "24px", textAlign: "left", backgroundColor: "#fafbfa" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", borderBottom: "1px solid var(--panel-border)", paddingBottom: "16px" }}>
                  <div>
                    <span style={{ fontSize: "0.7rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase" }}>Resumo do Faturamento</span>
                    <h3 style={{ fontSize: "1.85rem", fontWeight: 800, color: "var(--fg-color)", marginTop: "4px" }}>
                      R$ {animatedRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </h3>
                  </div>
                  <span className="badge badge-success" style={{ padding: "6px 12px" }}>
                    <span className="badge-dot"></span>
                    +{animatedPercent.toFixed(1).replace(".", ",")}% este mês
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: mockupVisible && isDesktop ? "1.2fr 0.8fr" : "1fr",
                    gap: "20px"
                  }}
                >
                  {/* Recent Bills List */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    <span style={{ fontSize: "0.7rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase" }}>Cobranças Recentes</span>
                    
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "white", border: "1px solid var(--panel-border)", padding: "12px", borderRadius: "var(--radius-md)" }}>
                      <div style={{ fontWeight: 600, color: "var(--fg-color)", fontSize: "0.85rem" }}>
                        João da Silva <span style={{ fontSize: "0.7rem", color: "var(--fg-light)", fontWeight: 400, marginLeft: "8px" }}>(Consultoria)</span>
                      </div>
                      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                        <strong style={{ color: "var(--fg-color)", fontSize: "0.85rem" }}>R$ 350,00</strong>
                        <span className="badge badge-success" style={{ fontSize: "0.65rem" }}>Pago</span>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "white", border: "1px solid var(--panel-border)", padding: "12px", borderRadius: "var(--radius-md)" }}>
                      <div style={{ fontWeight: 600, color: "var(--fg-color)", fontSize: "0.85rem" }}>
                        Maria Oliveira <span style={{ fontSize: "0.7rem", color: "var(--fg-light)", fontWeight: 400, marginLeft: "8px" }}>(Mensalidade Pilates)</span>
                      </div>
                      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                        <strong style={{ color: "var(--fg-color)", fontSize: "0.85rem" }}>R$ 180,00</strong>
                        <span className="badge badge-warning" style={{ fontSize: "0.65rem" }}>Pendente</span>
                      </div>
                    </div>
                  </div>

                  {/* Weekly Growth Chart */}
                  <div style={{ backgroundColor: "white", border: "1px solid var(--panel-border)", borderRadius: "var(--radius-md)", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "0.7rem", color: "var(--fg-light)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "12px" }}>Desempenho Semanal</span>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", height: "70px", padding: "0 10px" }}>
                      <div className="chart-bar" style={{ width: "28px", height: "35%", backgroundColor: "#a7f3d0", borderRadius: "4px 4px 0 0", transform: mockupVisible ? "scaleY(1)" : "scaleY(0)" }}></div>
                      <div className="chart-bar" style={{ width: "28px", height: "60%", backgroundColor: "#6ee7b7", borderRadius: "4px 4px 0 0", transform: mockupVisible ? "scaleY(1)" : "scaleY(0)" }}></div>
                      <div className="chart-bar" style={{ width: "28px", height: "25%", backgroundColor: "#a7f3d0", borderRadius: "4px 4px 0 0", transform: mockupVisible ? "scaleY(1)" : "scaleY(0)" }}></div>
                      <div className="chart-bar" style={{ width: "28px", height: "90%", backgroundColor: "var(--primary-color)", borderRadius: "4px 4px 0 0", transform: mockupVisible ? "scaleY(1)" : "scaleY(0)" }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFÍCIOS PRINCIPAIS */}
      <section id="beneficios" className="landing-section" style={{ backgroundColor: "#ffffff" }}>
        <div className="container">
          <div className="text-center-box">
            <h2>Quais são os ganhos reais para você?</h2>
            <p>A automação atua diretamente na saúde financeira do seu negócio autônomo.</p>
          </div>

          <div
            id="beneficios-stagger"
            className="animate-stagger"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "32px"
            }}
          >
            {[
              {
                icon: (
                  <svg style={{ width: "20px", height: "20px", color: "var(--primary-color)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                ),
                title: "Economize horas por semana",
                desc: "Elimine a digitação de mensagens manuais, envio de chaves copia-e-cola e envio de recibos individuais."
              },
              {
                icon: (
                  <svg style={{ width: "20px", height: "20px", color: "var(--primary-color)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>
                ),
                title: "Reduza a inadimplência",
                desc: "Lembretes automáticos e amigáveis enviados no WhatsApp do cliente antes e após o vencimento."
              },
              {
                icon: (
                  <svg style={{ width: "20px", height: "20px", color: "var(--primary-color)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                ),
                title: "Passe mais profissionalismo",
                desc: "Seu cliente recebe mensagens bem diagramadas com o Pix gerado e o recibo de pagamento em PDF automático."
              }
            ].map((b, i) => (
              <div
                key={i}
                className={`card stagger-card ${staggerVisible ? "visible" : ""}`}
                style={{
                  display: "flex",
                  gap: "16px",
                  backgroundColor: "#fafbfa",
                  transitionDelay: staggerVisible ? `${i * 90}ms` : "0ms"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "36px", width: "36px", flexShrink: 0, backgroundColor: "var(--primary-light)", borderRadius: "var(--radius-md)" }}>
                  {b.icon}
                </div>
                <div>
                  <h4 style={{ fontSize: "1.1rem", marginBottom: "6px" }}>{b.title}</h4>
                  <p style={{ fontSize: "0.85rem" }}>{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA (Timeline premium) */}
      <section id="como-funciona" className="landing-section" style={{ backgroundColor: "#fafbfa" }}>
        <div className="container" style={{ maxWidth: "680px" }}>
          <div className="text-center-box">
            <h2>Como funciona a automação</h2>
            <p>A configuração do Recebify Pay é direta e rápida de implementar.</p>
          </div>

          <div className="timeline" id="timeline-box">
            <div
              className="timeline-progress"
              style={{
                transform: timelineVisible ? "scaleY(1)" : "scaleY(0)",
                transformOrigin: "top",
                transition: "transform 1.5s cubic-bezier(0.16, 1, 0.3, 1)"
              }}
            ></div>
            {[
              {
                title: "Etapa 1: Conectar o WhatsApp",
                desc: "Leva menos de 1 minuto. Basta escanear o QR Code gerado no painel da plataforma utilizando o seu aplicativo do WhatsApp."
              },
              {
                title: "Etapa 2: Cadastro Simples",
                desc: "Cadastre seu cliente e o valor da fatura. O link de faturamento Pix copia-e-cola é gerado imediatamente."
              },
              {
                title: "Etapa 3: Lembretes automáticos",
                desc: "O sistema envia notificações amigáveis e configuradas no dia do vencimento direto pelo seu próprio número."
              },
              {
                title: "Etapa 4: Recibo Instantâneo",
                desc: "Assim que você confirmar o Pix no painel, o sistema gera o comprovante em PDF e envia no WhatsApp do cliente."
              }
            ].map((step, i) => (
              <div
                key={i}
                className={`timeline-item ${timelineVisible ? "visible" : ""}`}
                style={{
                  transitionDelay: timelineVisible ? `${i * 250}ms` : "0ms"
                }}
              >
                <div
                  className={`timeline-marker ${timelineVisible ? "active" : ""}`}
                  style={{
                    transitionDelay: timelineVisible ? `${i * 250}ms` : "0ms"
                  }}
                ></div>
                <h4 style={{ color: "var(--primary-dark)" }}>{step.title}</h4>
                <p style={{ fontSize: "0.85rem" }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RECURSOS */}
      <section id="recursos" className="landing-section" style={{ backgroundColor: "#ffffff" }}>
        <div className="container">
          <div className="text-center-box">
            <h2>Recursos e Diferenciais</h2>
            <p>Tudo o que você precisa para gerenciar sua carteira de clientes de forma profissional.</p>
          </div>

          <div id="recursos-stagger" className="features-grid animate-stagger">
            {[
              {
                title: "WhatsApp nativo",
                desc: "O cliente lê a notificação direto no celular, com taxas de visualização próximas a 100%."
              },
              {
                title: "Pix direto na sua conta",
                desc: "Não retemos seu dinheiro. O repasse cai 100% livre direto na sua conta bancária usual."
              },
              {
                title: "Sem intermediação",
                desc: "Livre de tarifas por transação. Sem taxas adicionais sobre boletos ou repasses."
              },
              {
                title: "Recibos em PDF",
                desc: "Comprovantes profissionais gerados automaticamente em formato PDF."
              },
              {
                title: "Lembretes recorrentes",
                desc: "Notificações automáticas amigáveis configuradas antes, no dia e após o vencimento."
              },
              {
                title: "Configuração simples",
                desc: "Livre de setups complexos. Ative e comece a enviar em poucos cliques."
              }
            ].map((feat, i) => (
              <div
                key={i}
                className={`card stagger-card ${featuresVisible ? "visible" : ""}`}
                style={{
                  padding: "20px",
                  backgroundColor: "#fafbfa",
                  transitionDelay: featuresVisible ? `${i * 90}ms` : "0ms"
                }}
              >
                <h4 style={{ fontSize: "1.05rem", marginBottom: "8px", color: "var(--primary-dark)", display: "flex", alignItems: "center", gap: "6px" }}>
                  <svg style={{ width: "14px", height: "14px", color: "var(--primary-color)", flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  {feat.title}
                </h4>
                <p style={{ fontSize: "0.8rem", lineHeight: 1.5 }}>{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CALCULADORA DE PERDAS */}
      <section id="calculadora" className="landing-section" style={{ backgroundColor: "#ecfdf5" }}>
        <div className="container" style={{ maxWidth: "800px" }}>
          <div className="card" style={{ padding: "32px", borderColor: "rgba(16, 185, 129, 0.25)", backgroundColor: "white" }}>
            <div style={{ textAlign: "center", maxWidth: "500px", margin: "0 auto 32px" }}>
              <span className="badge badge-success">Simulador de Inadimplência</span>
              <h3 style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: "12px", marginBottom: "8px" }}>Calcule o custo dos atrasos por ano</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>A falta de cobranças sistemáticas reduz o seu faturamento real de forma silenciosa.</p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: isDesktop ? "1.1fr 0.9fr" : "1fr",
                gap: "32px",
                alignItems: "center"
              }}
            >
              {/* Controls */}
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div className="form-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Valor Médio da Fatura</span>
                    <strong style={{ color: "var(--primary-dark)", fontSize: "1rem" }}>R$ {ticketMedio}</strong>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="1000"
                    step="50"
                    value={ticketMedio}
                    onChange={(e) => setTicketMedio(Number(e.target.value))}
                    style={{ width: "100%", accentColor: "var(--primary-color)", cursor: "pointer" }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "var(--fg-light)", marginTop: "4px" }}>
                    <span>R$ 50</span>
                    <span>R$ 1.000</span>
                  </div>
                </div>
                
                <div className="form-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Faturas Atrasadas/Mês</span>
                    <strong style={{ color: "var(--primary-dark)", fontSize: "1rem" }}>
                      {atrasados} {atrasados === 1 ? "cliente" : "clientes"}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="1"
                    value={atrasados}
                    onChange={(e) => setAtrasados(Number(e.target.value))}
                    style={{ width: "100%", accentColor: "var(--primary-color)", cursor: "pointer" }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "var(--fg-light)", marginTop: "4px" }}>
                    <span>1 cliente</span>
                    <span>20 clientes</span>
                  </div>
                </div>
              </div>

              {/* Results */}
              <div style={{ backgroundColor: "var(--danger-bg)", border: "1px solid rgba(239,68,68,0.15)", borderRadius: "var(--radius-md)", padding: "24px", textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "200px" }}>
                <div>
                  <span style={{ fontSize: "0.75rem", color: "var(--danger-color)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Perda Anual Estimada</span>
                  <h2 style={{ fontSize: "2.25rem", fontWeight: 800, color: "#b91c1c", marginTop: "8px" }}>
                    R$ {animatedLoss.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h2>
                  <p style={{ fontSize: "0.8rem", color: "#7f1d1d", marginTop: "6px", lineHeight: "1.5" }}>
                    Esse é o dinheiro trabalhado que deixa de entrar na sua conta por esquecimento ou falta de cobrança.
                  </p>
                </div>
                <div style={{ borderTop: "1px solid rgba(239, 68, 68, 0.15)", paddingTop: "12px", marginTop: "12px", fontSize: "0.8rem", color: "var(--fg-color)" }}>
                  Equivale a <strong style={{ color: "var(--primary-dark)" }}>{proYears} anos</strong> do plano Pro da Recebify Pay.
                </div>
              </div>
            </div>

            <div style={{ marginTop: "24px", display: "flex", justifyContent: "center" }}>
              <Link
                to="/cadastro"
                onClick={() => trackLead({ content_name: "Calculator CTA Parar de Perder Dinheiro" })}
                className="btn btn-primary btn-lg"
                style={{ width: "100%", maxWidth: "340px", fontWeight: 700 }}
              >
                Parar de Perder Dinheiro
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* INTEGRAÇÕES & SEGURANÇA */}
      <section className="landing-section" style={{ backgroundColor: "#ffffff" }}>
        <div className="container" style={{ display: "grid", gridTemplateColumns: isLargeDesktop ? "1.1fr 0.9fr" : "1fr", gap: "48px" }}>
          <div>
            <h2 style={{ marginBottom: "16px" }}>Integrações e Canais Estáveis</h2>
            <p style={{ marginBottom: "24px", color: "var(--fg-muted)" }}>Conecte as ferramentas que você já utiliza na sua operação de forma simples.</p>
            <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ padding: "12px 20px", backgroundColor: "#fafbfa", border: "1px solid var(--panel-border)", borderRadius: "var(--radius-md)", fontWeight: 700, fontSize: "0.95rem", color: "#25d366", display: "flex", alignItems: "center", gap: "8px" }}>
                <svg style={{ width: "16px", height: "16px", color: "#25d366" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                WhatsApp
              </div>
              <div style={{ padding: "12px 20px", backgroundColor: "#fafbfa", border: "1px solid var(--panel-border)", borderRadius: "var(--radius-md)", fontWeight: 700, fontSize: "0.95rem", color: "#32bcad", display: "flex", alignItems: "center", gap: "8px" }}>
                <svg style={{ width: "16px", height: "16px", color: "#32bcad" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="9" x2="15" y2="15"></line><line x1="15" y1="9" x2="9" y2="15"></line></svg>
                Pix Banco Central
              </div>
              <div style={{ padding: "12px 20px", backgroundColor: "#fafbfa", border: "1px solid var(--panel-border)", borderRadius: "var(--radius-md)", fontWeight: 700, fontSize: "0.95rem", color: "#4285f4", display: "flex", alignItems: "center", gap: "8px" }}>
                <svg style={{ width: "16px", height: "16px", color: "#4285f4" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
                Google Login
              </div>
            </div>
          </div>
          
          {/* Security Block */}
          <div className="card" style={{ backgroundColor: "#fafbfa", borderColor: "var(--primary-border)", display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "1.2rem", color: "var(--primary-dark)", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg style={{ width: "20px", height: "20px", color: "var(--primary-color)", flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              Repasse Financeiro Direto e Criptografia
            </h3>
            <p style={{ fontSize: "0.85rem", lineHeight: 1.5, color: "var(--fg-muted)" }}>
              Operamos com protocolos rígidos de segurança. Os pagamentos Pix de seus clientes caem 100% livres diretamente na sua chave bancária, sem retenção de saldos pela Recebify Pay.
            </p>
          </div>
        </div>
      </section>

      {/* PLANOS E COMPARATIVO */}
      <section id="planos" className="landing-section" style={{ backgroundColor: "#fafbfa" }}>
        <div className="container">
          <div className="text-center-box">
            <h2>Planos e Assinaturas</h2>
            <p>Escolha o plano ideal para a escala de clientes do seu negócio.</p>
          </div>

          <div
            id="landing-plans-grid"
            className="animate-stagger"
            style={{
              display: "grid",
              gridTemplateColumns: plansVisible && isDesktop ? "repeat(3, 1fr)" : "1fr",
              gap: "24px"
            }}
          >
            {plansList.map((p, i) => {
              const isPro = p.slug === "pro";
              return (
                <div
                  key={p.slug}
                  className={`card stagger-card ${plansVisible ? "visible" : ""} ${isPro ? "btn-shine" : ""}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "20px",
                    backgroundColor: "white",
                    borderColor: isPro ? "var(--primary-color)" : "var(--panel-border)",
                    boxShadow: isPro ? "var(--shadow-lg)" : "var(--shadow-md)",
                    position: "relative",
                    transitionDelay: plansVisible ? `${i * 90}ms` : "0ms"
                  }}
                >
                  {isPro && (
                    <div style={{ position: "absolute", top: "-14px", right: "24px", backgroundColor: "var(--primary-color)", color: "white", padding: "4px 12px", borderRadius: "var(--radius-pill)", fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase" }}>
                      Mais popular
                    </div>
                  )}
                  <div>
                    <h3 style={{ fontSize: "1.25rem", color: "var(--fg-color)" }}>{p.name}</h3>
                    <p style={{ fontSize: "0.8rem", marginTop: "4px", color: "var(--fg-muted)" }}>{p.desc}</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                    <span style={{ fontSize: "2.1rem", fontWeight: 800, color: "var(--fg-color)" }}>R$ {p.price}</span>
                    <span style={{ color: "var(--fg-muted)", fontSize: "0.8rem" }}>/ {p.slug === "starter" ? "grátis por 14 dias" : "mês"}</span>
                  </div>
                  
                  <Link
                    to="/cadastro"
                    search={{ plano: p.slug }}
                    onClick={() => trackLead({ content_name: `Pricing Plan Selection - ${p.name}` })}
                    className={`btn ${isPro ? "btn-primary" : "btn-secondary"}`}
                    style={{ width: "100%", fontWeight: 700 }}
                  >
                    {p.slug === "starter" ? "Iniciar Teste Grátis" : `Começar com ${p.name}`}
                  </Link>

                  <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.8rem", paddingTop: "12px", borderTop: "1px solid var(--panel-border)" }}>
                    {p.features.map((feat, idx) => (
                      <li key={idx} style={{ display: "flex", gap: "8px", color: "var(--fg-muted)" }}>
                        <svg style={{ width: "14px", height: "14px", color: "var(--primary-color)", flexShrink: 0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                        </svg>
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="landing-section" style={{ backgroundColor: "#ffffff" }}>
        <div className="container" style={{ maxWidth: "720px" }}>
          <div className="text-center-box">
            <h2>Perguntas Frequentes</h2>
            <p>Respostas rápidas para as principais dúvidas sobre nossa plataforma.</p>
          </div>

          <div className="accordion">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="accordion-item">
                  <button
                    className="accordion-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    {faq.q}
                    <ChevronDown
                      style={{
                        width: "14px",
                        height: "14px",
                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                        color: "var(--fg-light)"
                      }}
                    />
                  </button>
                  <div
                    className="accordion-content"
                    style={{
                      maxHeight: isOpen ? "300px" : "0px",
                      paddingTop: isOpen ? "8px" : "0px",
                      paddingBottom: isOpen ? "16px" : "0px",
                      transition: "max-height 0.4s cubic-bezier(0.16, 1, 0.3, 1), padding 0.4s ease"
                    }}
                  >
                    <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)", padding: "0 20px" }}>
                      {faq.a}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="landing-section" style={{ backgroundColor: "#ecfdf5", textAlign: "center", padding: "120px 0" }}>
        <div className="container" style={{ maxWidth: "800px", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <h2 style={{ fontSize: "2.5rem", lineHeight: "1.15", marginBottom: "16px", fontWeight: 800 }}>
            Pronto para economizar tempo e reduzir a inadimplência?
          </h2>
          <p style={{ fontSize: "1.1rem", color: "var(--fg-muted)", marginBottom: "32px", maxWidth: "580px" }}>
            Comece seu teste gratuito de 14 dias hoje mesmo. Leva menos de 2 minutos para configurar.
          </p>
          <Link
            to="/cadastro"
            onClick={() => trackLead({ content_name: "Footer CTA Criar Conta Grátis" })}
            className="btn btn-primary btn-lg btn-shine"
            style={{ boxShadow: "0 4px 18px rgba(16, 185, 129, 0.25)" }}
          >
            Iniciar teste grátis
            <svg style={{ width: "18px", height: "18px" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: "1px solid var(--panel-border)", padding: "48px 0", backgroundColor: "#ffffff", fontSize: "0.85rem", color: "var(--fg-muted)" }}>
        <div className="container" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "40px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "var(--radius-md)", background: "linear-gradient(135deg, var(--primary-color), var(--primary-hover))", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "white", fontSize: "0.95rem" }}>R</div>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--fg-color)" }}>Recebify Pay</span>
            </div>
            <p style={{ maxWidth: "320px", lineHeight: "1.6", marginBottom: "20px" }}>Automatize cobranças Pix pelo WhatsApp de forma ética, segura e profissional.</p>
          </div>
          <div>
            <h4 style={{ fontSize: "0.9rem", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--fg-color)" }}>Produto</h4>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px" }}>
              <li><a href="#como-funciona" style={{ color: "var(--fg-muted)" }}>Como Funciona</a></li>
              <li><a href="#calculadora" style={{ color: "var(--fg-muted)" }}>Simulador de Perdas</a></li>
              <li><a href="#planos" style={{ color: "var(--fg-muted)" }}>Planos</a></li>
            </ul>
          </div>
          <div>
            <h4 style={{ fontSize: "0.9rem", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--fg-color)" }}>Legal</h4>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px" }}>
              <li><Link to="/termos" style={{ color: "var(--fg-muted)" }}>Termos de Uso</Link></li>
              <li><Link to="/privacidade" style={{ color: "var(--fg-muted)" }}>Privacidade</Link></li>
              <li>
                <button
                  onClick={() => {
                    window.location.href = "mailto:" + ["contato", "recebifypay.site"].join("@");
                  }}
                  style={{ color: "var(--fg-muted)", background: "transparent", border: 0, padding: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}
                >
                  <Mail style={{ width: "14px", height: "14px" }} />
                  Suporte Técnico
                </button>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="container" style={{ marginTop: "32px", borderTop: "1px solid var(--panel-border)", paddingTop: "24px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "16px", fontSize: "0.8rem", color: "var(--fg-light)" }}>
          <span>&copy; 2026 Recebify Pay. Todos os direitos reservados.</span>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
            <Link to="/termos" style={{ color: "var(--fg-light)" }}>Termos de Uso</Link>
            <Link to="/privacidade" style={{ color: "var(--fg-light)" }}>Política de Privacidade</Link>
            
            <span style={{ color: "var(--panel-border)" }}>|</span>

            <a
              href="https://wa.me/5575988499476"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-emerald-600 font-semibold"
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
                style={{ color: "var(--fg-light)" }}
                title="Instagram Oficial"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61590954541615"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--fg-light)" }}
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
        <div
          className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-background/80 backdrop-blur-md border-t border-border sm:hidden"
          style={{ animation: "fade-up-landing 0.6s ease-out backwards" }}
        >
          <Link
            to="/cadastro"
            className="btn btn-primary"
            style={{ width: "100%", padding: "14px 28px", fontWeight: "bold", fontSize: "0.85rem", display: "flex", justifyContent: "center" }}
          >
            Criar conta grátis · 14 dias sem cartão
          </Link>
        </div>
      )}
    </div>
  );
}
