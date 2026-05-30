import { Check, CheckCheck } from "lucide-react";

export function WhatsAppMock() {
  return (
    <div className="relative mx-auto w-full max-w-[320px] rounded-[2.5rem] border-8 border-foreground/90 bg-foreground/90 shadow-elegant">
      <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-foreground" />
      <div className="overflow-hidden rounded-[1.8rem] bg-[#e5ddd5] dark:bg-[#0b141a]">
        {/* Header */}
        <div className="flex items-center gap-3 bg-[#075e54] px-4 pb-3 pt-8 text-white">
          <div className="h-9 w-9 rounded-full gradient-primary flex items-center justify-center font-bold text-sm">RP</div>
          <div className="flex-1">
            <p className="text-sm font-semibold">Recebify Pay</p>
            <p className="text-[10px] opacity-80">online agora</p>
          </div>
        </div>
        {/* Messages */}
        <div className="space-y-2 px-3 py-4 min-h-[380px]">
          <Bubble from="them" delay="0s">
            Olá Maria! 👋 Tudo bem? Sua mensalidade do plano Premium vence amanhã (R$ 149,90).
          </Bubble>
          <Bubble from="them" delay="0.2s">
            Pague em segundos com o Pix abaixo:
            <div className="mt-2 grid place-items-center rounded-md bg-white p-3">
              <div className="grid grid-cols-8 gap-px">
                {Array.from({ length: 64 }).map((_, i) => {
                  const isForeground = ((i * 13 + (i % 8) * 7 + Math.floor(i / 8) * 11) % 5) < 3;
                  return (
                    <div
                      key={i}
                      className={`h-2 w-2 ${isForeground ? "bg-foreground" : "bg-white"}`}
                    />
                  );
                })}
              </div>
              <p className="mt-2 text-[10px] font-mono text-foreground">R$ 149,90 · Pix copia e cola</p>
            </div>
          </Bubble>
          <Bubble from="me" delay="0.6s">
            Acabei de pagar! 🙏
          </Bubble>
          <Bubble from="them" delay="0.9s">
            ✅ Pagamento confirmado! Obrigado, Maria. Recibo enviado por e-mail.
          </Bubble>
        </div>
      </div>
    </div>
  );
}

function Bubble({ from, children, delay }: { from: "me" | "them"; children: React.ReactNode; delay: string }) {
  const me = from === "me";
  return (
    <div className={`flex animate-fade-up ${me ? "justify-end" : "justify-start"}`} style={{ animationDelay: delay }}>
      <div
        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed shadow-soft ${me ? "bg-[#dcf8c6] text-foreground rounded-br-sm" : "bg-white text-foreground rounded-bl-sm dark:bg-[#202c33] dark:text-foreground"
          }`}
      >
        {children}
        <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-foreground/50">
          12:42 {me && <CheckCheck className="h-3 w-3 text-primary" />}
          {!me && <Check className="h-3 w-3" />}
        </div>
      </div>
    </div>
  );
}
