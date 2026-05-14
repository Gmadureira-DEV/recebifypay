import { createFileRoute } from "@tanstack/react-router";
import { DashboardHeader } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Send, CheckCheck, Bot } from "lucide-react";

export const Route = createFileRoute("/dashboard/whatsapp")({
  component: WhatsAppPage,
});

const conversations = [
  { name: "Maria Silva", last: "Acabei de pagar! 🙏", time: "14:42", unread: 0, active: true },
  { name: "João Pereira", last: "Pode me enviar o Pix?", time: "13:20", unread: 2 },
  { name: "Ana Costa", last: "Pagamento confirmado ✅", time: "12:08" },
  { name: "Paulo Mendes", last: "Lembrete enviado por automação", time: "10:30" },
  { name: "Lúcia Souza", last: "Obrigada!", time: "Ontem" },
  { name: "Ricardo Lima", last: "Posso pagar amanhã?", time: "Ontem", unread: 1 },
];

function WhatsAppPage() {
  return (
    <>
      <DashboardHeader title="WhatsApp" subtitle="Conversas, automações e histórico em tempo real." />
      <div className="grid h-[calc(100vh-4rem)] grid-cols-1 md:grid-cols-[320px_1fr]">
        {/* List */}
        <aside className="border-r bg-card">
          <div className="border-b p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Buscar conversa..." className="pl-9 h-9 bg-muted/50" />
            </div>
          </div>
          <div className="overflow-y-auto">
            {conversations.map((c) => (
              <button
                key={c.name}
                className={`flex w-full items-center gap-3 border-b p-3 text-left transition-colors hover:bg-muted/40 ${c.active ? "bg-muted/60" : ""}`}
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="gradient-primary text-xs font-bold text-primary-foreground">
                    {c.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="truncate text-sm font-semibold">{c.name}</p>
                    <span className="text-[10px] text-muted-foreground">{c.time}</span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{c.last}</p>
                </div>
                {c.unread ? (
                  <Badge className="h-5 min-w-5 rounded-full px-1.5 text-[10px] gradient-primary text-primary-foreground">
                    {c.unread}
                  </Badge>
                ) : null}
              </button>
            ))}
          </div>
        </aside>

        {/* Chat */}
        <section className="flex flex-col bg-[#e5ddd5]/30 dark:bg-[#0b141a]/30">
          <div className="flex items-center gap-3 border-b bg-card p-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="gradient-primary text-xs font-bold text-primary-foreground">MS</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">Maria Silva</p>
              <p className="text-[10px] text-primary">online</p>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-6">
            <div className="text-center">
              <span className="rounded-full bg-card px-3 py-1 text-[10px] text-muted-foreground">Hoje</span>
            </div>

            <Msg from="me" auto>Olá Maria! 👋 Sua mensalidade vence amanhã (R$ 149,90).</Msg>
            <Msg from="me" auto>
              Pague em segundos com o Pix abaixo:
              <div className="mt-2 grid place-items-center rounded-md bg-card p-3">
                <div className="grid grid-cols-8 gap-px">
                  {Array.from({ length: 64 }).map((_, i) => (
                    <div key={i} className={`h-2 w-2 ${Math.random() > 0.5 ? "bg-foreground" : "bg-card"}`} />
                  ))}
                </div>
                <p className="mt-2 text-[10px] font-mono">R$ 149,90</p>
              </div>
            </Msg>
            <Msg from="them">Acabei de pagar! 🙏</Msg>
            <Msg from="me" auto>✅ Pagamento confirmado! Obrigado, Maria. Recibo enviado por e-mail.</Msg>
          </div>

          <div className="border-t bg-card p-3">
            <div className="flex items-center gap-2">
              <Input placeholder="Digite uma mensagem..." className="bg-muted/50" />
              <Button size="icon" className="gradient-primary text-primary-foreground">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function Msg({ from, children, auto }: { from: "me" | "them"; children: React.ReactNode; auto?: boolean }) {
  const me = from === "me";
  return (
    <div className={`flex ${me ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[70%] rounded-2xl px-3.5 py-2.5 text-sm shadow-soft ${
          me ? "bg-[#dcf8c6] text-foreground rounded-br-sm" : "bg-card text-foreground rounded-bl-sm"
        }`}
      >
        {auto && (
          <div className="mb-1 flex items-center gap-1 text-[10px] text-primary">
            <Bot className="h-3 w-3" /> Enviada por automação
          </div>
        )}
        <div>{children}</div>
        <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-foreground/50">
          14:42 {me && <CheckCheck className="h-3 w-3 text-primary" />}
        </div>
      </div>
    </div>
  );
}
