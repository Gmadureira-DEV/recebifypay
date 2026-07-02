import type { PlanType } from "@/hooks/use-auth";

export interface PlanDefinition {
  id: PlanType;
  name: string;
  price: string;
  desc: string;
  features: string[];
  highlight?: boolean;
}

export const PLANS: PlanDefinition[] = [
  {
    id: "starter",
    name: "Starter (Teste Grátis)",
    price: "0",
    desc: "Para começar a automatizar e testar a plataforma.",
    features: [
      "Período de teste de 15 dias",
      "Conexão de WhatsApp (1 instância)",
      "Cadastro de clientes e cobranças",
      "Geração de PIX incluída",
      "Acompanhamento de recebimentos",
      "Emissão manual de recibos",
      "Dashboard financeiro básico"
    ]
  },
  {
    id: "pro",
    name: "Pro",
    price: "79",
    desc: "Para negócios em crescimento que querem automatizar tudo.",
    highlight: true,
    features: [
      "Tudo do plano Starter",
      "Recibos enviados automaticamente",
      "Envio de lembretes automáticos",
      "Templates de mensagens personalizados",
      "Tags de clientes para organização",
      "Histórico de faturas detalhado",
      "Exportação de dados em Excel/CSV"
    ]
  },
  {
    id: "business",
    name: "Business",
    price: "199",
    desc: "Para times e operações maiores que precisam de controle total.",
    features: [
      "Tudo do plano Pro",
      "Personalização futura de recibos",
      "Cobranças recorrentes automáticas",
      "Múltiplas conexões de WhatsApp",
      "Sistema de equipe (Owner/Admin/Staff)",
      "Página de pagamento personalizada (logo, cor, layout)",
      "Relatórios e estatísticas avançados"
    ]
  }
];
