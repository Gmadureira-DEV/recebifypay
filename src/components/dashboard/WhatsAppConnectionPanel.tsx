import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  MessageCircle,
  QrCode,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import {
  getWhatsAppStatusFn,
  disconnectWhatsAppFn,
  requestWhatsAppPairingCodeFn,
} from "@/lib/whatsapp";

interface WhatsAppConnectionPanelProps {
  /** Called when the connection status changes */
  onStatusChange?: (connected: boolean) => void;
  /** User profile to pre-fill phone and check whatsapp_connected */
  profile?: {
    phone?: string | null;
    whatsapp_connected?: boolean | null;
  } | null;
  /** Called to refresh the profile after connect/disconnect */
  onRefreshProfile?: () => void;
}

/**
 * WhatsApp connection panel with QR Code and Pairing Code support.
 * Reusable in Onboarding and Settings.
 */
export function WhatsAppConnectionPanel({
  onStatusChange,
  profile,
  onRefreshProfile,
}: WhatsAppConnectionPanelProps) {
  const [whatsappStatus, setWhatsappStatus] = useState<
    "connected" | "disconnected" | "connecting"
  >("disconnected");
  const [whatsappQr, setWhatsappQr] = useState<string | null>(null);
  const [whatsappLoading, setWhatsappLoading] = useState(false);
  const [whatsappError, setWhatsappError] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  const [isPairingMode, setIsPairingMode] = useState(false);
  const [pairingPhone, setPairingPhone] = useState("");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [requestingPairing, setRequestingPairing] = useState(false);
  const [showQrFirst, setShowQrFirst] = useState(false);
  const [isTutorialExpanded, setIsTutorialExpanded] = useState(false);

  const getWhatsAppStatus = useServerFn(getWhatsAppStatusFn);
  const disconnectWhatsApp = useServerFn(disconnectWhatsAppFn);
  const requestWhatsAppPairingCode = useServerFn(requestWhatsAppPairingCodeFn);

  const isConnected =
    whatsappStatus === "connected" || !!profile?.whatsapp_connected;

  // Poll status while not connected
  useEffect(() => {
    if (isConnected || disconnecting) return;

    let active = true;
    const startTime = Date.now();
    const TIMEOUT_MS = 120000;

    const fetchStatus = async () => {
      if (Date.now() - startTime >= TIMEOUT_MS) {
        if (active) {
          setWhatsappError(
            "Tempo limite de conexao atingido (2 minutos). Por favor, tente novamente."
          );
          setPairingCode(null);
        }
        cleanup();
        return;
      }

      try {
        const res = await getWhatsAppStatus({
          data: { preventQr: isPairingMode },
        });
        if (!active) return;

        if (res.error) {
          setWhatsappError(res.error);
          cleanup();
          return;
        }

        setWhatsappStatus(res.status);
        if (res.status === "connected") {
          setWhatsappQr(null);
          setWhatsappError(null);
          setPairingCode(null);
          onRefreshProfile?.();
          cleanup();
        } else {
          if (res.qrcode) setWhatsappQr(res.qrcode);
          setWhatsappError(null);
        }
      } catch (err: any) {
        if (!active) return;
        setWhatsappError(err.message || "Erro de conexao com o servidor.");
        cleanup();
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);

    function cleanup() {
      active = false;
      clearInterval(interval);
    }

    return cleanup;
  }, [isConnected, disconnecting, isPairingMode]);

  useEffect(() => {
    onStatusChange?.(isConnected);
  }, [isConnected]);

  useEffect(() => {
    if (whatsappStatus === "connected") {
      import("@/lib/pixel")
        .then(({ trackWhatsAppConnected, trackContact }) => {
          trackWhatsAppConnected({ timestamp: Date.now() });
          trackContact({ content_name: "WhatsApp Connected" });
        })
        .catch(console.error);
    }
  }, [whatsappStatus]);

  const handleDisconnectWhatsApp = async () => {
    if (
      !confirm(
        "Tem certeza que deseja desconectar o WhatsApp atual? Isso ira invalidar a conexao e parar os disparos ate que voce conecte novamente."
      )
    )
      return;
    setDisconnecting(true);
    setWhatsappLoading(true);
    try {
      const res = await disconnectWhatsApp();
      if (res.error) {
        toast.error("Erro ao desconectar: " + res.error);
      } else {
        toast.success("WhatsApp desconectado com sucesso!");
        setWhatsappStatus("disconnected");
        setWhatsappQr(null);
        onRefreshProfile?.();
      }
    } catch {
      toast.error("Erro de rede ao desconectar.");
    } finally {
      setDisconnecting(false);
      setWhatsappLoading(false);
    }
  };

  const handleGeneratePairingCode = async () => {
    if (!pairingPhone.trim()) return;
    setRequestingPairing(true);
    setWhatsappError(null);
    try {
      const res = await requestWhatsAppPairingCode({
        data: { phone: pairingPhone.trim() },
      });
      if (res.error) {
        if (res.fallbackToQr) {
          toast.warning(
            "Código de Pareamento não suportado pelo servidor. Usando QR Code."
          );
          setShowQrFirst(true);
          setIsPairingMode(false);
          if (res.qrcode) setWhatsappQr(res.qrcode);
        } else {
          setWhatsappError(res.error);
        }
      } else if (res.pairingCode) {
        setPairingCode(res.pairingCode);
        toast.success("Código de Pareamento gerado com sucesso!");
      }
    } catch (err: any) {
      setWhatsappError(
        err.message || "Erro de rede ao solicitar código de pareamento."
      );
    } finally {
      setRequestingPairing(false);
    }
  };

  if (disconnecting) {
    return (
      <div className="space-y-3 py-4 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
        <p className="text-sm font-medium">Desconectando número atual...</p>
        <p className="text-xs text-muted-foreground">
          Limpando a sessão na API...
        </p>
      </div>
    );
  }

  if (isConnected) {
    return (
      <div className="space-y-4 w-full text-center">
        <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <div>
          <h3 className="font-semibold text-base text-foreground">
            WhatsApp Conectado!
          </h3>
          <p className="text-xs text-muted-foreground mt-1 px-4">
            Sua conta de WhatsApp está ativa e pronta para enviar cobranças
            automáticas para seus clientes.
          </p>
        </div>
        <div className="pt-4 border-t w-full">
          <Button
            variant="destructive"
            onClick={handleDisconnectWhatsApp}
            className="w-full flex items-center justify-center gap-1.5 font-medium shadow-soft text-xs cursor-pointer"
            disabled={whatsappLoading}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Desconectar WhatsApp (Trocar Número)
          </Button>
        </div>
      </div>
    );
  }

  if (whatsappStatus === "connecting" && showQrFirst && !whatsappQr) {
    return (
      <div className="space-y-3 py-4 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
        <p className="text-sm font-medium">Estabelecendo conexão...</p>
        <p className="text-xs text-muted-foreground">
          Aguarde enquanto autenticamos o aparelho.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 w-full text-left px-1">
      {whatsappError && (
        <div className="p-3 bg-destructive/10 text-destructive text-xs rounded-lg border border-destructive/20 font-medium text-center">
          {whatsappError}
          <button
            type="button"
            onClick={() => {
              setWhatsappError(null);
              setIsPairingMode(false);
              setShowQrFirst(false);
              setPairingCode(null);
            }}
            className="block mx-auto mt-2 underline text-[10px] cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!isPairingMode && !showQrFirst ? (
        <div className="space-y-4 text-center">
          <p className="text-xs text-muted-foreground">
            Escolha o método de conexão para o seu WhatsApp. O código de
            pareamento é recomendado caso você esteja usando apenas o seu
            celular.
          </p>
          <div className="grid grid-cols-1 gap-3 pt-2">
            <Button
              onClick={() => {
                setIsPairingMode(true);
                setPairingPhone(profile?.phone || "");
              }}
              className="w-full h-11 px-4 bg-primary hover:bg-primary-hover text-white font-semibold flex items-center justify-center gap-2 rounded-lg transition-all duration-200 shadow-sm hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 text-sm cursor-pointer"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Conectar com Número (Pairing Code)</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setShowQrFirst(true);
                setWhatsappError(null);
              }}
              className="w-full h-11 px-4 border border-border bg-white hover:bg-slate-50 text-slate-800 font-semibold flex items-center justify-center gap-2 rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 text-sm cursor-pointer"
            >
              <QrCode className="h-4 w-4 shrink-0" />
              <span>Conectar com QR Code</span>
            </Button>
          </div>
        </div>
      ) : isPairingMode ? (
        <div className="space-y-4">
          {!pairingCode ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="wp-pairing-phone" className="text-xs font-semibold text-foreground">
                  Número do WhatsApp (com DDD)
                </Label>
                <Input
                  id="wp-pairing-phone"
                  placeholder="Ex: (11) 99999-9999"
                  value={pairingPhone}
                  onChange={(e) => setPairingPhone(e.target.value)}
                  disabled={requestingPairing}
                  className="h-10 text-sm focus-visible:ring-2 focus-visible:ring-primary"
                />
                <p className="text-[11px] text-muted-foreground font-medium">
                  Digite o número com DDD. Apenas números brasileiros são
                  suportados.
                </p>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsPairingMode(false);
                    setWhatsappError(null);
                  }}
                  className="flex-1 h-10 text-xs font-semibold border-border hover:bg-slate-100"
                  disabled={requestingPairing}
                >
                  Voltar
                </Button>
                <Button
                  onClick={handleGeneratePairingCode}
                  disabled={requestingPairing || !pairingPhone.trim()}
                  className="flex-1 h-10 bg-primary hover:bg-primary-hover text-white font-semibold text-xs shadow-sm hover:shadow-glow focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {requestingPairing ? (
                    <div className="flex items-center gap-1.5 justify-center">
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>Gerando...</span>
                    </div>
                  ) : (
                    "Gerar Código"
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-5 text-center">
              <p className="text-xs text-muted-foreground">
                Digite o código abaixo no WhatsApp do seu celular:
              </p>
              <div className="py-4 px-6 bg-zinc-100 dark:bg-zinc-900 border rounded-2xl max-w-xs mx-auto">
                <span className="font-mono text-3xl font-black tracking-[0.2em] text-primary select-all">
                  {pairingCode}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsTutorialExpanded(!isTutorialExpanded)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setIsTutorialExpanded(!isTutorialExpanded);
                  }
                }}
                aria-expanded={isTutorialExpanded}
                aria-controls="wp-pairing-tutorial"
                className="w-full flex items-center justify-between p-3.5 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/50 dark:bg-zinc-900/30 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 cursor-pointer transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shadow-xs font-sans text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-[#10b981]">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground font-display">
                      Não sabe conectar usando Código?
                    </h4>
                    <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
                      Clique aqui para ver como conectar utilizando o código de
                      pareamento.
                    </p>
                  </div>
                </div>
                {isTutorialExpanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200" />
                )}
              </button>

              <div
                id="wp-pairing-tutorial"
                role="region"
                className={`transition-all duration-300 ease-in-out overflow-hidden text-left ${
                  isTutorialExpanded
                    ? "max-h-[500px] opacity-100 mt-2"
                    : "max-h-0 opacity-0"
                }`}
              >
                <div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/20 dark:bg-zinc-900/10 space-y-3.5 text-xs text-muted-foreground leading-relaxed">
                  <p className="font-bold text-foreground text-[10px] uppercase tracking-wider font-display">
                    Como conectar
                  </p>
                  <ol className="list-decimal list-inside space-y-2 text-zinc-600 dark:text-zinc-400 font-medium">
                    <li>
                      Abra o <span className="text-foreground">WhatsApp</span>{" "}
                      no celular.
                    </li>
                    <li>
                      Toque em{" "}
                      <span className="text-foreground">
                        Configurações - Aparelhos conectados
                      </span>{" "}
                      (Android e iPhone).
                    </li>
                    <li>
                      Toque em{" "}
                      <span className="text-foreground">
                        Conectar um aparelho
                      </span>
                      .
                    </li>
                    <li>
                      Escolha{" "}
                      <span className="text-foreground">
                        Conectar com número de telefone
                      </span>{" "}
                      (em vez de QR Code).
                    </li>
                    <li>
                      Digite o código gerado pelo{" "}
                      <span className="text-foreground">Recebify Pay</span>.
                    </li>
                  </ol>
                  <div className="p-3 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 rounded-lg border border-emerald-500/20 text-[11px] font-semibold">
                    Após confirmar o código no WhatsApp, a conexão será
                    realizada automaticamente.
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <div className="flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground animate-pulse">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Aguardando pareamento no celular...
                </div>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setPairingCode(null);
                    setIsPairingMode(false);
                    setWhatsappError(null);
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground mt-2"
                >
                  Cancelar e Voltar
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4 w-full text-center">
          <div className="text-xs text-muted-foreground px-2">
            Abra o WhatsApp no seu celular, vá em{" "}
            <strong>Aparelhos conectados</strong> &gt;{" "}
            <strong>Conectar um aparelho</strong> e aponte a câmera para o QR
            Code abaixo.
          </div>
          <div className="relative mx-auto border rounded-xl p-3 bg-white shadow-soft flex items-center justify-center min-h-[200px] min-w-[200px]">
            {whatsappQr ? (
              <img
                src={whatsappQr}
                alt="WhatsApp QR Code"
                className="h-[200px] w-[200px] object-contain rounded-md"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="text-[10px] text-muted-foreground font-medium">
                  Gerando QR Code...
                </span>
              </div>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground italic">
            O QR code expira e se renova automaticamente a cada 40 segundos
            para sua segurança.
          </p>
          <Button
            variant="ghost"
            onClick={() => {
              setShowQrFirst(false);
              setWhatsappQr(null);
              setWhatsappError(null);
            }}
            className="text-xs text-muted-foreground hover:text-foreground w-full"
          >
            Voltar para opções
          </Button>
        </div>
      )}
    </div>
  );
}
