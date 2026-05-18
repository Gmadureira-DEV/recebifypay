import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Wand2, Copy, MessageCircle, Bot } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/ia")({
  component: IAPage,
});

const EXAMPLES = [
  "Cliente atrasado 3 dias",
  "Lembrete gentil de vencimento amanhã",
  "Cliente VIP, sempre pontual",
  "Segunda tentativa de cobrança após 7 dias",
];

function buildMessage(situation: string) {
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
  const [situation, setSituation] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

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

  return (
    <>
      <DashboardHeader
        title="IA de Cobrança"
        subtitle="Gere mensagens personalizadas em segundos."
      />
      <div className="space-y-5 p-4 sm:p-6 lg:p-8">
        <Card className="relative overflow-hidden p-6">
          <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl gradient-primary shadow-glow">
              <Sparkles className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Cobre com elegância. Sem constrangimento.</h2>
              <p className="text-sm text-muted-foreground">Descreva a situação e gere uma mensagem pronta.</p>
            </div>
          </div>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="font-display text-base font-semibold">Descreva a situação do cliente</h3>
            <Textarea
              value={situation}
              onChange={(e) => setSituation(e.target.value)}
              rows={5}
              placeholder="Ex: Cliente atrasado 3 dias, primeira vez que atrasa..."
              className="mt-3"
            />
            <p className="mt-3 mb-2 text-xs font-medium text-muted-foreground">Exemplos</p>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <Badge
                  key={ex}
                  variant="outline"
                  className="cursor-pointer hover:bg-muted"
                  onClick={() => setSituation(ex)}
                >
                  {ex}
                </Badge>
              ))}
            </div>
            <Button
              onClick={generate}
              disabled={generating}
              className="mt-4 w-full gradient-primary text-primary-foreground shadow-soft"
            >
              <Wand2 className="mr-1 h-4 w-4" />
              {generating ? "Gerando..." : "Gerar mensagem"}
            </Button>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-base font-semibold">Resultado</h3>
            {!result ? (
              <div className="mt-6 grid place-items-center rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                <div>
                  <Bot className="mx-auto mb-2 h-8 w-8 opacity-50" />
                  Sua mensagem aparecerá aqui
                </div>
              </div>
            ) : (
              <>
                <div className="mt-3 rounded-xl bg-muted/50 p-4 text-sm leading-relaxed">
                  {result}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" onClick={copy} className="flex-1">
                    <Copy className="mr-1 h-4 w-4" /> Copiar
                  </Button>
                  <Button onClick={sendWhats} className="flex-1 bg-[#25D366] text-white hover:bg-[#1ebe5b]">
                    <MessageCircle className="mr-1 h-4 w-4" /> Enviar WhatsApp
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
