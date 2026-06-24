import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout } from "@/components/LegalLayout";

export const Route = createFileRoute("/termos")({
  component: TermosPage,
  head: () => ({
    meta: [
      { title: "Termos de Uso — Recebify Pay" },
      { name: "description", content: "Termos e condições de uso da plataforma Recebify Pay." },
    ],
  }),
});

function TermosPage() {
  return (
    <LegalLayout title="Termos de Uso" updated="15 de maio de 2026">
      <h2>1. Descrição do serviço</h2>
      <p>
        A Recebify Pay é uma plataforma de software como serviço (SaaS) que permite a usuários autônomos e pequenos
        negócios automatizarem cobranças via WhatsApp, gerarem pagamentos Pix, acompanharem recebimentos e gerenciarem
        a relação financeira com seus próprios clientes.
      </p>

      <h2>2. Responsabilidades do usuário</h2>
      <ul>
        <li>Fornecer informações cadastrais verdadeiras, completas e atualizadas.</li>
        <li>Manter a confidencialidade das credenciais de acesso à conta.</li>
        <li>Utilizar a plataforma de acordo com a legislação brasileira vigente, incluindo LGPD e regras de comunicação eletrônica.</li>
        <li>Obter o devido consentimento dos seus clientes para envio de mensagens automáticas pelo WhatsApp.</li>
        <li>Não usar a plataforma para finalidades ilícitas, fraudulentas ou abusivas (spam, golpes, conteúdo proibido).</li>
      </ul>

      <h2>3. Limitações de responsabilidade</h2>
      <p>
        A Recebify Pay atua como ferramenta intermediária e não se responsabiliza por: (i) falhas de terceiros como
        provedores de Pix, bancos e a infraestrutura do WhatsApp; (ii) inadimplência dos clientes do usuário; (iii)
        bloqueios aplicados por operadoras ou pelo WhatsApp em decorrência do uso indevido pelo usuário.
        Nossa responsabilidade total fica limitada ao valor pago pelo usuário nos últimos 12 meses de assinatura.
      </p>

      <h2>4. Cancelamento e reembolso</h2>
      <p>
        Você pode cancelar sua assinatura a qualquer momento, sem multa, diretamente nas configurações da conta. O acesso
        permanece ativo até o fim do período já pago. Reembolsos integrais são concedidos em até 7 dias após a contratação,
        conforme o Código de Defesa do Consumidor. Após esse prazo, não há devolução proporcional do período em uso.
      </p>

      <h2>5. Foro</h2>
      <p>
        Fica eleito o foro da comarca de <strong>São Paulo/SP, Brasil</strong>, com renúncia de qualquer outro, por mais
        privilegiado que seja, para dirimir quaisquer controvérsias oriundas destes Termos.
      </p>
    </LegalLayout>
  );
}
