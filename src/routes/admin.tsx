import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  checkAdmin,
  adminGetOverview,
  adminListUsers,
  adminUpdatePlan,
  adminResetOnboarding,
  adminDeleteUser,
  adminSetAdmin,
  adminListLogs,
} from "@/lib/admin.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuSeparator, DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Shield, Users, FileBarChart, ScrollText, CreditCard, MoreVertical, AlertTriangle, Copy,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  component: AdminPanel,
  head: () => ({ meta: [{ title: "Painel Administrativo — Recebify Pay" }, { name: "robots", content: "noindex,nofollow" }] }),
});

type UserRow = {
  user_id: string;
  display_name: string | null;
  email: string | null;
  plan: string;
  onboarded: boolean;
  created_at: string;
  is_admin: boolean;
};

function AdminPanel() {
  const navigate = useNavigate();
  const check = useServerFn(checkAdmin);
  const { loading: authLoading, session } = useAuth();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    // Aguarda o AuthProvider terminar de restaurar a sessão do localStorage
    if (authLoading) return;

    // Sem sessão → vai ao login sem nem chamar a API
    if (!session) {
      toast.error("Faça login para acessar o painel administrativo.");
      navigate({ to: "/login" });
      return;
    }

    check({})
      .then((res) => {
        if (!res.isAdmin) {
          toast.error("Acesso negado: seu usuário não possui a role 'admin'.");
          navigate({ to: "/dashboard" });
        } else {
          setAuthorized(true);
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);

        if (msg.includes("Missing server env") || msg.includes("Missing Supabase")) {
          const hint =
            "Variáveis de ambiente ausentes no servidor. " +
            "Configure SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY " +
            "em Vercel → Project → Settings → Environment Variables.";
          setAuthError(hint);
          toast.error(hint, { duration: 10000 });
          return;
        }

        if (msg.includes("Unauthorized")) {
          toast.error("Sessão expirada. Faça login novamente.");
          navigate({ to: "/login" });
          return;
        }

        toast.error(`Erro ao verificar permissões: ${msg}`);
        navigate({ to: "/dashboard" });
      });
  }, [authLoading, session]);

  if (authError) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#111827] p-8">
        <div className="max-w-lg rounded-xl border border-red-800 bg-[#1f2937] p-8 text-center">
          <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-red-400" />
          <h2 className="mb-2 text-lg font-bold text-white">Erro de configuração do servidor</h2>
          <p className="text-sm text-gray-300">{authError}</p>
          <div className="mt-4 rounded-lg bg-[#111827] p-3 text-left font-mono text-xs text-gray-400">
            <p>SUPABASE_URL=https://xxx.supabase.co</p>
            <p>SUPABASE_ANON_KEY=eyJ...</p>
            <p>SUPABASE_SERVICE_ROLE_KEY=eyJ...</p>
          </div>
        </div>
      </div>
    );
  }

  if (authLoading || authorized !== true) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#111827]">
        <div className="text-sm text-gray-400">Verificando permissões…</div>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen w-full bg-[#111827] text-gray-100">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-800 bg-[#1f2937] lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-gray-800 px-5">
          <Shield className="h-5 w-5 text-red-500" />
          <span className="font-bold">Admin Panel</span>
          <Badge className="ml-auto bg-red-600 hover:bg-red-600 text-white border-0">ADMIN</Badge>
        </div>
        <div className="p-5 text-xs text-gray-400">
          Painel Administrativo<br />Recebify Pay
        </div>
        <div className="mt-auto p-3 border-t border-gray-800">
          <Button
            variant="ghost"
            className="w-full justify-start text-gray-300 hover:bg-gray-800 hover:text-white"
            onClick={() => navigate({ to: "/dashboard" })}
          >
            ← Voltar ao Dashboard
          </Button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 lg:p-8">
        <div className="mb-6 flex items-center gap-3">
          <Shield className="h-6 w-6 text-red-500" />
          <h1 className="text-2xl font-bold">Painel Administrativo — Recebify Pay</h1>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-[#1f2937] border border-gray-800">
            <TabsTrigger value="overview"><FileBarChart className="h-4 w-4 mr-2" />Visão Geral</TabsTrigger>
            <TabsTrigger value="users"><Users className="h-4 w-4 mr-2" />Usuários</TabsTrigger>
            <TabsTrigger value="stripe"><CreditCard className="h-4 w-4 mr-2" />Testes Stripe</TabsTrigger>
            <TabsTrigger value="logs"><ScrollText className="h-4 w-4 mr-2" />Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="overview"><OverviewTab /></TabsContent>
          <TabsContent value="users"><UsersTab /></TabsContent>
          <TabsContent value="stripe"><StripeTab /></TabsContent>
          <TabsContent value="logs"><LogsTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function OverviewTab() {
  const getOverview = useServerFn(adminGetOverview);
  const [data, setData] = useState<Awaited<ReturnType<typeof adminGetOverview>> | null>(null);

  useEffect(() => { getOverview({}).then(setData).catch(() => toast.error("Erro ao carregar")); }, []);

  if (!data) return <div className="text-gray-400">Carregando estatísticas…</div>;

  const stats = [
    { label: "Total de usuários", value: data.totalUsers },
    { label: "Plano Starter", value: data.plans.starter ?? 0 },
    { label: "Plano Pro", value: data.plans.pro ?? 0 },
    { label: "Plano Business", value: data.plans.business ?? 0 },
    { label: "Total de clientes", value: data.totalClients },
    { label: "Cobranças criadas", value: data.totalCharges },
    { label: "Cobranças pagas", value: data.paidCharges },
  ];

  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <Card key={s.label} className="bg-[#1f2937] border-gray-800 p-5">
          <div className="text-xs uppercase tracking-wide text-gray-400">{s.label}</div>
          <div className="mt-2 text-3xl font-bold text-white">{s.value}</div>
        </Card>
      ))}
    </div>
  );
}

function UsersTab() {
  const listUsers = useServerFn(adminListUsers);
  const updatePlan = useServerFn(adminUpdatePlan);
  const resetOnb = useServerFn(adminResetOnboarding);
  const setAdmin = useServerFn(adminSetAdmin);
  const deleteUser = useServerFn(adminDeleteUser);
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [search, setSearch] = useState("");
  const [confirmAdmin, setConfirmAdmin] = useState<UserRow | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<UserRow | null>(null);
  const [deleteStep, setDeleteStep] = useState(0);
  const [deleteText, setDeleteText] = useState("");

  const reload = () => listUsers({}).then((r) => setUsers(r as UserRow[])).catch(() => toast.error("Erro ao listar"));
  useEffect(() => { reload(); }, []);

  const filtered = useMemo(
    () => users.filter((u) => (u.email ?? "").toLowerCase().includes(search.toLowerCase()) || (u.display_name ?? "").toLowerCase().includes(search.toLowerCase())),
    [users, search]
  );

  const doUpdatePlan = async (u: UserRow, plan: "starter" | "pro" | "business") => {
    try {
      await updatePlan({ data: { targetUserId: u.user_id, plan } });
      toast.success(`Plano alterado para ${plan}`);
      reload();
    } catch (e: any) { toast.error(e.message); }
  };
  const doSimulate = (u: UserRow) => {
    localStorage.setItem("admin_view_user_id", u.user_id);
    localStorage.setItem("admin_view_user_name", u.display_name ?? u.email ?? "Usuário");
    toast.success("Simulação ativada");
    navigate({ to: "/dashboard" });
  };
  const doReset = async (u: UserRow) => {
    try { await resetOnb({ data: { targetUserId: u.user_id } }); toast.success("Onboarding resetado"); }
    catch (e: any) { toast.error(e.message); }
  };
  const doSetAdmin = async () => {
    if (!confirmAdmin) return;
    try { await setAdmin({ data: { targetUserId: confirmAdmin.user_id } }); toast.success("Usuário promovido a admin"); reload(); }
    catch (e: any) { toast.error(e.message); }
    setConfirmAdmin(null);
  };
  const doDelete = async () => {
    if (!confirmDelete || deleteText !== "EXCLUIR") return;
    try {
      await deleteUser({ data: { targetUserId: confirmDelete.user_id, confirm: "EXCLUIR" } });
      toast.success("Usuário excluído");
      reload();
    } catch (e: any) { toast.error(e.message); }
    setConfirmDelete(null); setDeleteStep(0); setDeleteText("");
  };

  return (
    <div className="space-y-4">
      <Input
        placeholder="Buscar por nome ou email…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm bg-[#1f2937] border-gray-700 text-white"
      />
      <Card className="bg-[#1f2937] border-gray-800 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-gray-800 hover:bg-transparent">
              <TableHead className="text-gray-400">Nome</TableHead>
              <TableHead className="text-gray-400">Email</TableHead>
              <TableHead className="text-gray-400">Plano</TableHead>
              <TableHead className="text-gray-400">Cadastro</TableHead>
              <TableHead className="text-gray-400">Onboarding</TableHead>
              <TableHead className="text-gray-400 text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((u) => (
              <TableRow key={u.user_id} className="border-gray-800 hover:bg-gray-800/50">
                <TableCell className="text-white">
                  {u.display_name ?? "—"}
                  {u.is_admin && <Badge className="ml-2 bg-red-600 hover:bg-red-600 text-white border-0 text-[10px]">ADMIN</Badge>}
                </TableCell>
                <TableCell className="text-gray-300">{u.email}</TableCell>
                <TableCell><Badge variant="outline" className="border-gray-700 text-gray-200">{u.plan}</Badge></TableCell>
                <TableCell className="text-gray-400 text-xs">{new Date(u.created_at).toLocaleDateString("pt-BR")}</TableCell>
                <TableCell>
                  {u.onboarded ? <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white border-0">Concluído</Badge>
                    : <Badge variant="outline" className="border-amber-500 text-amber-400">Pendente</Badge>}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="text-gray-300 hover:bg-gray-700 hover:text-white">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-[#1f2937] border-gray-700 text-gray-100">
                      <DropdownMenuLabel>Plano</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => doUpdatePlan(u, "starter")}>Definir como Starter</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => doUpdatePlan(u, "pro")}>Definir como Pro</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => doUpdatePlan(u, "business")}>Definir como Business</DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-gray-700" />
                      <DropdownMenuItem onClick={() => doSimulate(u)}>Simular acesso</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => doReset(u)}>Resetar onboarding</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setConfirmAdmin(u)}>Tornar admin</DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-gray-700" />
                      <DropdownMenuItem
                        onClick={() => { setConfirmDelete(u); setDeleteStep(1); }}
                        className="text-red-400 focus:text-red-400 focus:bg-red-950"
                      >
                        Excluir usuário
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow className="border-gray-800"><TableCell colSpan={6} className="text-center text-gray-500 py-8">Nenhum usuário encontrado</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Confirm set admin */}
      <Dialog open={!!confirmAdmin} onOpenChange={(o) => !o && setConfirmAdmin(null)}>
        <DialogContent className="bg-[#1f2937] border-gray-700 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-amber-400" /> Promover a administrador?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-300">
            <strong>{confirmAdmin?.email}</strong> terá acesso TOTAL ao painel administrativo, podendo gerenciar e excluir usuários. Confirma?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAdmin(null)} className="border-gray-700 text-gray-200">Cancelar</Button>
            <Button onClick={doSetAdmin} className="bg-red-600 hover:bg-red-700">Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm delete (double step) */}
      <Dialog open={!!confirmDelete} onOpenChange={(o) => { if (!o) { setConfirmDelete(null); setDeleteStep(0); setDeleteText(""); } }}>
        <DialogContent className="bg-[#1f2937] border-gray-700 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400"><AlertTriangle className="h-5 w-5" /> Excluir usuário</DialogTitle>
          </DialogHeader>
          {deleteStep === 1 ? (
            <>
              <p className="text-sm text-gray-300">
                Tem certeza que deseja excluir <strong>{confirmDelete?.email}</strong>? Esta ação removerá clientes, cobranças e a conta do usuário permanentemente.
              </p>
              <DialogFooter>
                <Button variant="outline" onClick={() => { setConfirmDelete(null); setDeleteStep(0); }} className="border-gray-700 text-gray-200">Cancelar</Button>
                <Button onClick={() => setDeleteStep(2)} className="bg-red-600 hover:bg-red-700">Continuar</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-300">Digite <strong>EXCLUIR</strong> para confirmar:</p>
              <Input value={deleteText} onChange={(e) => setDeleteText(e.target.value)} className="bg-[#111827] border-gray-700 text-white" />
              <DialogFooter>
                <Button variant="outline" onClick={() => { setConfirmDelete(null); setDeleteStep(0); setDeleteText(""); }} className="border-gray-700 text-gray-200">Cancelar</Button>
                <Button onClick={doDelete} disabled={deleteText !== "EXCLUIR"} className="bg-red-600 hover:bg-red-700">Excluir</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StripeTab() {
  const [testMode, setTestMode] = useState(true);
  const copy = (v: string) => { navigator.clipboard.writeText(v); toast.success("Copiado"); };
  return (
    <div className="space-y-6">
      <Card className="bg-[#1f2937] border-gray-800 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold">Modo Teste</h3>
            <p className="text-sm text-gray-400">Alterna entre <code>pk_test_</code> e <code>pk_live_</code></p>
          </div>
          <div className="flex items-center gap-3">
            {testMode && <Badge className="bg-red-600 hover:bg-red-600 text-white border-0">MODO TESTE</Badge>}
            <Switch checked={testMode} onCheckedChange={setTestMode} />
          </div>
        </div>
      </Card>
      <Card className="bg-[#1f2937] border-gray-800 p-6 space-y-3">
        <h3 className="text-white font-semibold">Cartão de teste</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          {[
            { label: "Número", value: "4242 4242 4242 4242" },
            { label: "Validade", value: "12/29" },
            { label: "CVC", value: "123" },
          ].map((c) => (
            <div key={c.label} className="rounded-lg border border-gray-700 bg-[#111827] p-3">
              <div className="text-xs text-gray-400">{c.label}</div>
              <div className="flex items-center justify-between mt-1">
                <code className="text-white">{c.value}</code>
                <Button size="icon" variant="ghost" onClick={() => copy(c.value)} className="h-6 w-6 text-gray-300"><Copy className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function LogsTab() {
  const listLogs = useServerFn(adminListLogs);
  const [logs, setLogs] = useState<any[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [sinceFilter, setSinceFilter] = useState("");

  const reload = () => listLogs({ data: { action: actionFilter || undefined, since: sinceFilter || undefined } }).then(setLogs).catch(() => toast.error("Erro"));
  useEffect(() => { reload(); }, [actionFilter, sinceFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Input placeholder="Filtrar por ação (ex: update_plan)" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="max-w-xs bg-[#1f2937] border-gray-700 text-white" />
        <Input type="date" value={sinceFilter} onChange={(e) => setSinceFilter(e.target.value)} className="max-w-xs bg-[#1f2937] border-gray-700 text-white" />
      </div>
      <Card className="bg-[#1f2937] border-gray-800 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-gray-800 hover:bg-transparent">
              <TableHead className="text-gray-400">Data/hora</TableHead>
              <TableHead className="text-gray-400">Admin</TableHead>
              <TableHead className="text-gray-400">Ação</TableHead>
              <TableHead className="text-gray-400">Usuário afetado</TableHead>
              <TableHead className="text-gray-400">Detalhes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((l) => (
              <TableRow key={l.id} className="border-gray-800 hover:bg-gray-800/50">
                <TableCell className="text-gray-300 text-xs">{new Date(l.created_at).toLocaleString("pt-BR")}</TableCell>
                <TableCell className="text-white">{l.admin_email ?? l.admin_id.slice(0, 8)}</TableCell>
                <TableCell><Badge variant="outline" className="border-gray-700 text-gray-200">{l.action}</Badge></TableCell>
                <TableCell className="text-gray-300">{l.target_email ?? l.target_user_id ?? "—"}</TableCell>
                <TableCell className="text-gray-400 text-xs">{l.details ? JSON.stringify(l.details) : "—"}</TableCell>
              </TableRow>
            ))}
            {logs.length === 0 && (
              <TableRow className="border-gray-800"><TableCell colSpan={5} className="text-center text-gray-500 py-8">Nenhum log encontrado</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

