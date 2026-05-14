import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Wand2, Copy, RefreshCw, Bot } from "lucide-react";

export const Route = createFileRoute("/dashboard/ia")({
  component: IAPage,
});

const tones = ["Gentil", "Profissional", "Amigável", "Direto", "Empático"];
const samples = [
  {
    tone: "Gentil",
    text: "Olá Maria! 🌷 Tudo bem? Passando aqui só pra lembrar carinhosamente que sua mensalidade de R$ 149,90 vence amanhã. Já preparei o Pix pra facilitar — qualquer coisa é só me chamar. Um abraço!",
  },
  {
    tone: "Profissional",
    text: "Olá, Maria. Esperamos que esteja bem. Sua fatura no valor de R$ 149,90 vence em 15/05/2026. Segue abaixo o Pix para pagamento. Em caso de dúvidas, estamos à disposição.",
  },
  {
    tone: "Amigável",
    text: "Eaí Maria! 👋 Tudo certo? Sua mensalidade de R$ 149,90 vence amanhã, beleza? Já tô mandando o Pix aqui embaixo pra facilitar 😉",
  },
];

function IAPage() {
  return (
    <>
      <DashboardHeader
        title="IA de cobrança"
        subtitle="Mensagens personalizadas geradas por IA — educadas, profissionais e eficazes."
      />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        {/* Hero card */}
        <Card className="relative overflow-hidden p-7">
          <div className="absolute inset-0 grid-pattern opacity-40" />
          <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl gradient-primary shadow-glow">
              <Sparkles className="h-7 w-7 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <h2 className="font-display text-xl font-bold">Cobre com elegância. Sem constrangimento.</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Nossa IA estuda o histórico de cada cliente e gera mensagens com o tom certo.
              </p>
            </div>
            <Button className="gradient-primary text-primary-foreground shadow-soft">
              <Wand2 className="mr-1 h-4 w-4" /> Gerar nova
            </Button>
          </div>
        </Card>

        {/* Generator */}
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-1">
            <h3 className="font-display text-base font-semibold">Configurações</h3>
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">Tom da mensagem</p>
                <div className="flex flex-wrap gap-1.5">
                  {tones.map((t, i) => (
                    <Badge
                      key={t}
                      variant={i === 0 ? "default" : "outline"}
                      className={`cursor-pointer ${i === 0 ? "gradient-primary text-primary-foreground border-0" : ""}`}
                    >
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">Tipo</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Lembrete", "Vencimento", "Atraso", "Follow-up"].map((t, i) => (
                    <Badge
                      key={t}
                      variant={i === 0 ? "default" : "outline"}
                      className={`cursor-pointer ${i === 0 ? "gradient-primary text-primary-foreground border-0" : ""}`}
                    >
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">Contexto adicional</p>
                <Textarea
                  rows={3}
                  placeholder="Ex: Cliente VIP há 2 anos, sempre pontual..."
                  className="text-xs"
                />
              </div>
              <Button className="w-full gradient-primary text-primary-foreground shadow-soft">
                <Wand2 className="mr-1 h-4 w-4" /> Gerar mensagem
              </Button>
            </div>
          </Card>

          <div className="space-y-3 lg:col-span-2">
            {samples.map((s, i) => (
              <Card key={i} className="group p-5 transition-all hover:shadow-elegant">
                <div className="flex items-start gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-[10px]">{s.tone}</Badge>
                      <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <Button variant="ghost" size="icon" className="h-7 w-7"><Copy className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><RefreshCw className="h-3.5 w-3.5" /></Button>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{s.text}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
