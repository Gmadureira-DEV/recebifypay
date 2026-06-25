import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout } from "@/components/LegalLayout";

export const Route = createFileRoute("/privacidade")({
  component: PrivacidadePage,
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Recebify Pay" },
      { name: "description", content: "Como a Recebify Pay coleta, usa e protege os seus dados em conformidade com a LGPD." },
    ],
  }),
});

function PrivacidadePage() {
  return (
    <LegalLayout title="Política de Privacidade" updated="15 de maio de 2026">
      <h2>Quem somos</h2>
      <p>
        A <strong>Recebify Pay</strong> é uma plataforma SaaS brasileira de automação de cobranças via WhatsApp e Pix,
        desenvolvida para autônomos, profissionais liberais e pequenos negócios. Esta política descreve como tratamos
        os dados pessoais dos nossos usuários e dos clientes cadastrados em suas contas.
      </p>

      <h2>Quais dados coletamos</h2>
      <ul>
        <li><strong>Dados de cadastro:</strong> nome completo e e-mail do usuário titular da conta.</li>
        <li><strong>Dados dos seus clientes:</strong> nome, telefone e e-mail dos clientes que você cadastra para serem cobrados.</li>
        <li><strong>Histórico de cobranças:</strong> valores, vencimentos, status de pagamento e mensagens enviadas.</li>
        <li><strong>Dados de uso:</strong> informações técnicas necessárias ao funcionamento da plataforma (logs de acesso, IP, dispositivo).</li>
      </ul>

      <h2>Como usamos os dados</h2>
      <ul>
        <li><strong>Operação do serviço:</strong> criar cobranças, gerar Pix e enviar mensagens via WhatsApp em seu nome.</li>
        <li><strong>Notificações:</strong> avisar você e seus clientes sobre cobranças, pagamentos confirmados e atualizações relevantes.</li>
        <li><strong>Melhoria do produto:</strong> análise agregada e anônima de uso para evoluir funcionalidades e desempenho.</li>
      </ul>

      <h2>Compartilhamento com terceiros</h2>
      <p>
        Não vendemos nem cedemos seus dados. Compartilhamos informações estritamente necessárias apenas com:
      </p>
      <ul>
        <li><strong>PSPs (Provedores de Serviços de Pagamento):</strong> para liquidar Pix e processar cobranças.</li>
        <li><strong>API oficial do WhatsApp:</strong> para envio de mensagens automáticas em seu próprio número.</li>
      </ul>

      <h2>Direitos do titular</h2>
      <p>
        Em conformidade com a LGPD, você pode solicitar a qualquer momento o acesso, a correção ou a exclusão dos seus
        dados pessoais. Basta enviar um e-mail para{" "}
        <a href="mailto:recebifypay.contato@gmail.com">recebifypay.contato@gmail.com</a> e atenderemos em até 15 dias.
      </p>

      <h2>Conformidade com a LGPD</h2>
      <p>
        A Recebify Pay segue integralmente a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018). Adotamos
        medidas técnicas e organizacionais para proteger os dados tratados, incluindo criptografia em trânsito e em
        repouso, controles de acesso e servidores hospedados em território nacional.
      </p>
    </LegalLayout>
  );
}
