import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  CheckCircle2,
  MessageCircle,
  QrCode,
  Loader2,
  Plus,
  Star,
  Trash2,
  Edit2,
  Smartphone,
  RefreshCw,
  XCircle,
  Lock
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import {
  listWhatsAppInstancesServerFn,
  createWhatsAppInstanceServerFn,
  renameWhatsAppInstanceServerFn,
  setDefaultWhatsAppInstanceServerFn,
  deleteWhatsAppInstanceServerFn,
  getWhatsAppInstanceStatusForInstanceFn,
  requestWhatsAppPairingCodeFn,
  type WhatsAppInstanceItem
} from "@/lib/whatsapp";
import { canAccessFeatureClient } from "@/lib/gating";

interface MultiWhatsAppManagerProps {
  profile?: any;
  onRefreshProfile?: () => void;
}

export function MultiWhatsAppManager({ profile, onRefreshProfile }: MultiWhatsAppManagerProps) {
  const isBusiness = canAccessFeatureClient(profile, "multiple_whatsapps");

  const [instances, setInstances] = useState<WhatsAppInstanceItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  // New instance modal
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newInstanceName, setNewInstanceName] = useState("");
  const [creating, setCreating] = useState(false);

  // Connect modal state (QR Code or Pairing Code for a specific instance)
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [activeInstance, setActiveInstance] = useState<WhatsAppInstanceItem | null>(null);
  const [connectMode, setConnectMode] = useState<"choose" | "qr" | "pairing">("choose");
  const [instanceQr, setInstanceQr] = useState<string | null>(null);
  const [pairingPhone, setPairingPhone] = useState("");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [requestingPairing, setRequestingPairing] = useState(false);
  const [pollingStatus, setPollingStatus] = useState(false);

  // Rename modal
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameTargetId, setRenameTargetId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState("");
  const [renaming, setRenaming] = useState(false);

  const listInstancesSrv = useServerFn(listWhatsAppInstancesServerFn);
  const createInstanceSrv = useServerFn(createWhatsAppInstanceServerFn);
  const renameInstanceSrv = useServerFn(renameWhatsAppInstanceServerFn);
  const setDefaultSrv = useServerFn(setDefaultWhatsAppInstanceServerFn);
  const deleteInstanceSrv = useServerFn(deleteWhatsAppInstanceServerFn);
  const getStatusForInstanceSrv = useServerFn(getWhatsAppInstanceStatusForInstanceFn);
  const requestPairingCodeSrv = useServerFn(requestWhatsAppPairingCodeFn);

  const loadInstances = async () => {
    setLoadingList(true);
    try {
      const data = await listInstancesSrv({});
      setInstances(data || []);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao carregar conexões do WhatsApp.");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadInstances();
  }, [profile?.plan]);

  // Status Poller when Connect Modal is open for an instance
  useEffect(() => {
    if (!connectModalOpen || !activeInstance || activeInstance.status === "connected") return;

    let active = true;
    const fetchStatus = async () => {
      try {
        const res = await getStatusForInstanceSrv({
          data: {
            instanceId: activeInstance.id,
            preventQr: connectMode === "pairing",
          },
        });

        if (!active) return;
        if (res.status === "connected") {
          toast.success(`Conexão "${activeInstance.name}" estabelecida com sucesso!`);
          setConnectModalOpen(false);
          loadInstances();
          onRefreshProfile?.();
        } else if (res.qrcode) {
          setInstanceQr(res.qrcode);
        }
      } catch (err) {
        // Silent poll error
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [connectModalOpen, activeInstance, connectMode]);

  const handleCreateInstance = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newInstanceName.trim();
    if (!cleanName || creating) return;

    setCreating(true);
    try {
      const res = await createInstanceSrv({ data: { name: cleanName } });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Nova conexão de WhatsApp criada com sucesso!");
        setNewModalOpen(false);
        setNewInstanceName("");
        
        // Reload list and automatically trigger connection screen for the new instance
        const updatedList = await listInstancesSrv({});
        const freshList = updatedList || [];
        setInstances(freshList);

        const createdInst =
          freshList.find((inst) => inst.id === res.instanceId) ||
          freshList.find((inst) => inst.name === cleanName) ||
          freshList[freshList.length - 1];

        if (createdInst) {
          openConnectModal(createdInst);
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao criar conexão.");
    } finally {
      setCreating(false);
    }
  };

  const handleSetDefault = async (instanceId: string) => {
    try {
      const res = await setDefaultSrv({ data: { instanceId } });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Instância padrão atualizada!");
        loadInstances();
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao definir padrão.");
    }
  };

  const handleDelete = async (instance: WhatsAppInstanceItem) => {
    if (!confirm(`Tem certeza que deseja excluir a conexão "${instance.name}"?`)) return;

    try {
      const res = await deleteInstanceSrv({ data: { instanceId: instance.id } });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`Conexão "${instance.name}" excluída.`);
        loadInstances();
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao excluir instância.");
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTargetId || !renameInput.trim()) return;

    setRenaming(true);
    try {
      const res = await renameInstanceSrv({
        data: { instanceId: renameTargetId, name: renameInput.trim() },
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success("Nome da conexão atualizado!");
        setRenameModalOpen(false);
        setRenameTargetId(null);
        setRenameInput("");
        loadInstances();
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao renomear.");
    } finally {
      setRenaming(false);
    }
  };

  const openConnectModal = (inst: WhatsAppInstanceItem) => {
    setActiveInstance(inst);
    setConnectMode("choose");
    setInstanceQr(null);
    setPairingCode(null);
    setPairingPhone(profile?.phone || "");
    setConnectModalOpen(true);
  };

  const handleGeneratePairingCode = async () => {
    if (!pairingPhone.trim() || !activeInstance) return;
    setRequestingPairing(true);
    try {
      const res = await requestPairingCodeSrv({
        data: { phone: pairingPhone.trim() },
      });
      if (res.error) {
        toast.error(res.error);
      } else if (res.pairingCode) {
        setPairingCode(res.pairingCode);
        toast.success("Código de Pareamento gerado!");
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao solicitar código.");
    } finally {
      setRequestingPairing(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-muted/30 p-4 rounded-xl border border-border">
        <div>
          <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary" /> Instâncias de WhatsApp Conectadas
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isBusiness
              ? "Gerencie múltiplas conexões para disparos paralelos e organização de equipes."
              : "No plano Business você pode adicionar e usar múltiplos números de WhatsApp simultaneamente."}
          </p>
        </div>

        <div>
          {isBusiness ? (
            <Button
              onClick={() => setNewModalOpen(true)}
              className="btn btn-primary font-bold text-xs flex items-center gap-1.5 shadow-soft"
            >
              <Plus className="w-4 h-4" /> Nova Conexão WhatsApp
            </Button>
          ) : (
            <Button
              disabled
              className="btn btn-secondary font-medium text-xs flex items-center gap-1.5 opacity-60"
              title="Múltiplas conexões exigem o plano Business"
            >
              <Lock className="w-3.5 h-3.5" /> Múltiplas Conexões (Business)
            </Button>
          )}
        </div>
      </div>

      {/* Connection Instances List */}
      <div className="space-y-3">
        {loadingList ? (
          <div className="p-8 text-center text-xs text-muted-foreground">Carregando instâncias...</div>
        ) : instances.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
            Nenhuma conexão configurada ainda. Clique em "+ Nova Conexão WhatsApp" para iniciar.
          </div>
        ) : (
          instances.map((inst) => (
            <div
              key={inst.id}
              className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                inst.isDefault ? "bg-primary/5 border-primary/30" : "bg-white border-border hover:border-muted-foreground/30"
              }`}
            >
              {/* Info */}
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                  inst.status === "connected" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                }`}>
                  <Smartphone className="w-5 h-5" />
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-sm text-foreground font-semibold">{inst.name}</strong>
                    {inst.isDefault && (
                      <span className="badge badge-success text-[0.62rem] px-2 py-0.5 flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-current" /> Padrão
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                    <span>{inst.phoneNumber || "Número não pareado"}</span>
                    <span>•</span>
                    <span>Instância: <code className="font-mono text-[0.7rem] bg-muted px-1 rounded">{inst.instanceName}</code></span>
                  </div>
                </div>
              </div>

              {/* Status & Actions */}
              <div className="flex items-center gap-2 flex-wrap">
                {inst.status === "connected" ? (
                  <span className="badge badge-success text-xs px-2.5 py-1">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Conectado
                  </span>
                ) : (
                  <Button
                    onClick={() => openConnectModal(inst)}
                    className="btn btn-primary btn-xs font-bold flex items-center gap-1"
                  >
                    <QrCode className="w-3.5 h-3.5" /> Conectar
                  </Button>
                )}

                {!inst.isDefault && (
                  <Button
                    variant="outline"
                    onClick={() => handleSetDefault(inst.id)}
                    className="btn btn-ghost btn-xs text-xs font-medium"
                    title="Definir como conexão padrão"
                  >
                    Definir Padrão
                  </Button>
                )}

                <Button
                  variant="ghost"
                  onClick={() => {
                    setRenameTargetId(inst.id);
                    setRenameInput(inst.name);
                    setRenameModalOpen(true);
                  }}
                  className="btn btn-ghost btn-xs text-muted-foreground hover:text-foreground"
                  title="Renomear"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </Button>

                {instances.length > 1 && (
                  <Button
                    variant="ghost"
                    onClick={() => handleDelete(inst)}
                    className="btn btn-ghost btn-xs text-rose-600 hover:text-rose-700"
                    title="Excluir Conexão"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Modal: Criar Nova Conexão ── */}
      <Dialog open={newModalOpen} onOpenChange={setNewModalOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="font-bold text-base flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" /> Nova Conexão de WhatsApp
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateInstance} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="inst-name">Nome Identificador da Conexão</Label>
              <Input
                id="inst-name"
                placeholder="Ex: WhatsApp Suporte, Financeiro 2, Vendas"
                value={newInstanceName}
                onChange={(e) => setNewInstanceName(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Nome interno para você identificar este número no sistema.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setNewModalOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={creating || !newInstanceName.trim()} className="btn btn-primary font-bold">
                {creating ? "Criando..." : "Criar Conexão"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Modal: Renomear Conexão ── */}
      <Dialog open={renameModalOpen} onOpenChange={setRenameModalOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">Renomear Conexão</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleRename} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="rename-input">Nome da Conexão</Label>
              <Input
                id="rename-input"
                value={renameInput}
                onChange={(e) => setRenameInput(e.target.value)}
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setRenameModalOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={renaming || !renameInput.trim()} className="btn btn-primary font-bold">
                {renaming ? "Salvando..." : "Salvar Nome"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Modal: Conectar / Parear Instância Selecionada ── */}
      <Dialog open={connectModalOpen} onOpenChange={setConnectModalOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="font-bold text-base flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-primary" /> Conectar {activeInstance?.name}
            </DialogTitle>
          </DialogHeader>

          <div className="py-4 space-y-4">
            {connectMode === "choose" ? (
              <div className="space-y-4 text-center">
                <p className="text-xs text-muted-foreground">
                  Escolha o método para conectar o número de WhatsApp da conexão <strong>"{activeInstance?.name}"</strong>.
                </p>
                <div className="grid grid-cols-1 gap-3 pt-2">
                  <Button
                    onClick={() => {
                      setConnectMode("pairing");
                      setPairingPhone(profile?.phone || "");
                    }}
                    className="gradient-primary text-white font-bold h-11 flex items-center justify-center gap-2 text-xs"
                  >
                    <MessageCircle className="w-4 h-4" /> Conectar via Número (Pairing Code)
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setConnectMode("qr");
                      getStatusForInstanceSrv({ data: { instanceId: activeInstance?.id } }).then((res) => {
                        if (res.qrcode) setInstanceQr(res.qrcode);
                      });
                    }}
                    className="font-medium h-11 flex items-center justify-center gap-2 text-xs"
                  >
                    <QrCode className="w-4 h-4" /> Conectar via QR Code
                  </Button>
                </div>
              </div>
            ) : connectMode === "qr" ? (
              <div className="space-y-4 text-center">
                <p className="text-xs text-muted-foreground">
                  Abra o WhatsApp do celular para a conexão <strong>"{activeInstance?.name}"</strong> e aponte para o QR Code abaixo.
                </p>

                <div className="mx-auto border rounded-xl p-3 bg-white shadow-soft flex items-center justify-center min-h-[200px] min-w-[200px] max-w-[220px]">
                  {instanceQr ? (
                    <img src={instanceQr} alt="QR Code" className="h-[200px] w-[200px] object-contain rounded-md" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 py-8">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                      <span className="text-xs text-muted-foreground">Gerando QR Code...</span>
                    </div>
                  )}
                </div>

                <Button variant="ghost" onClick={() => setConnectMode("choose")} className="text-xs text-muted-foreground">
                  Voltar para opções
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {!pairingCode ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="inst-pairing-phone">Número do WhatsApp (com DDD)</Label>
                      <Input
                        id="inst-pairing-phone"
                        placeholder="Ex: (11) 99999-9999"
                        value={pairingPhone}
                        onChange={(e) => setPairingPhone(e.target.value)}
                        disabled={requestingPairing}
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button variant="ghost" onClick={() => setConnectMode("choose")} className="flex-1 text-xs">Voltar</Button>
                      <Button
                        onClick={handleGeneratePairingCode}
                        disabled={requestingPairing || !pairingPhone.trim()}
                        className="btn btn-primary font-bold flex-1 text-xs"
                      >
                        {requestingPairing ? "Gerando..." : "Gerar Código"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 text-center">
                    <p className="text-xs text-muted-foreground">Digite este código no WhatsApp do celular:</p>
                    <div className="py-4 px-6 bg-zinc-100 dark:bg-zinc-900 border rounded-2xl max-w-xs mx-auto">
                      <span className="font-mono text-3xl font-black tracking-[0.2em] text-primary">{pairingCode}</span>
                    </div>
                    <Button variant="ghost" onClick={() => setPairingCode(null)} className="text-xs text-muted-foreground">
                      Voltar
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
