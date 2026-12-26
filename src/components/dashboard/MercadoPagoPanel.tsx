import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  getMercadoPagoStatusServerFn,
  connectMercadoPagoServerFn,
  disconnectMercadoPagoServerFn,
} from "@/lib/mercadopago";

export function MercadoPagoPanel() {
  const getStatus = useServerFn(getMercadoPagoStatusServerFn);
  const connect = useServerFn(connectMercadoPagoServerFn);
  const disconnect = useServerFn(disconnectMercadoPagoServerFn);
  const [connected, setConnected] = useState(false);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getStatus().then((r) => setConnected(r.connected)).catch(() => {});
  }, []);

  const run = async (action: () => Promise<{ connected: boolean }>, ok: string) => {
    setBusy(true);
    try {
      setConnected((await action()).connected);
      setToken("");
      toast.success(ok);
    } catch {
      toast.error("Não deu certo. Confira o Access Token.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ marginTop: 32, borderTop: "1px solid var(--panel-border)", paddingTop: 24 }}>
      <h3 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: 8 }}>Pix automático (Mercado Pago)</h3>
      <p style={{ fontSize: "0.82rem", color: "var(--fg-muted)", marginBottom: 16 }}>
        {connected
          ? "Conectado. O dinheiro cai na sua conta e a cobrança é baixada sozinha."
          : "Cole o Access Token da sua conta (Mercado Pago Developers → Suas integrações → Credenciais)."}
      </p>
      {connected ? (
        <button className="btn btn-sm" disabled={busy} onClick={() => run(() => disconnect(), "Mercado Pago desconectado.")}>
          Desconectar
        </button>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input type="password" autoComplete="off" className="form-input" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Access Token" />
          <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} disabled={busy || !token} onClick={() => run(() => connect({ data: { accessToken: token } }), "Mercado Pago conectado.")}>
            Conectar
          </button>
        </div>
      )}
    </div>
  );
}
