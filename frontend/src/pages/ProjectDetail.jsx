import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, Pencil, Trash2, Plus, Globe, KeyRound, Users, Gauge, Eye, EyeOff, Copy, Zap, RefreshCw, ShieldAlert, Wallet as WalletIcon } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useProjects } from "@/context/ProjectsContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { resolveImage, imageFocus, STATUS_COLOR, wave, exampleMetrics, fmtTime } from "@/lib/projects";
import { ProjectDialog } from "@/components/ProjectDialog";
import { ProjectHeader } from "@/components/ProjectHeader";
import { DomainDialog } from "@/components/DomainDialog";
import { DomainTable } from "@/components/DomainTable";
import { CredentialDialog } from "@/components/CredentialDialog";
import { WalletDialog } from "@/components/WalletDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ActivityList } from "@/components/ActivityList";

const ExampleTag = () => <span className="font-mono text-[9px] tracking-widest text-[#475569] border border-[#262B3D] rounded px-1.5 py-0.5">EXEMPLO</span>;

const Kpi = ({ icon: Icon, label, value, sub, color, id, example }) => (
  <div data-testid={id} className="panel p-5">
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <p className="font-mono text-[10px] tracking-[0.2em] text-[#64748B] uppercase truncate">{label}</p>
      {example ? <ExampleTag /> : <Icon className="h-4 w-4" style={{ color }} />}
    </div>
    <p className="font-display text-3xl font-bold text-white mt-3">{value}</p>
    <p className="text-xs text-[#94A3B8] mt-1">{sub}</p>
  </div>
);

/* ---------------- Overview ---------------- */
const Overview = ({ project: p, activity, onGoto }) => {
  const m = exampleMetrics(p.slug);
  const [busy, setBusy] = useState(false);
  const ping = () => {
    setBusy(true);
    setTimeout(() => { setBusy(false); toast.success(`${p.name}: conexão respondeu em ${m.latency} (simulação)`); }, 1000);
  };
  return (
    <div className="grid xl:grid-cols-[1.6fr_1fr] gap-6">
      <div className="panel p-6" data-testid="project-traffic-chart">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">TRÁFEGO · ÚLTIMAS 24H</p>
            <p className="font-display text-2xl font-bold text-white mt-1">{m.requests} <span className="text-sm font-normal text-[#94A3B8]">req/h</span></p>
          </div>
          <ExampleTag />
        </div>
        <div className="h-64 mt-6 -ml-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={wave(p.slug)}>
              <defs>
                <linearGradient id="detail-g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={p.color} stopOpacity={0.45} />
                  <stop offset="100%" stopColor={p.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1D212E" vertical={false} />
              <XAxis dataKey="h" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} interval={3} />
              <YAxis tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip contentStyle={{ background: "#161922", border: "1px solid #262B3D", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "#94A3B8" }} />
              <Area type="monotone" dataKey="v" name="req" stroke={p.color} strokeWidth={2} fill="url(#detail-g)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-6">
        <div className="panel p-6">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">SAÚDE DA CONEXÃO</p>
            <ExampleTag />
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            {[["Latência média", m.latency], ["Erros nas últimas 24h", m.errors], ["Endpoints monitorados", m.endpoints], ["Disponibilidade", m.uptime]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-[#1D212E] pb-3 last:border-0 last:pb-0">
                <dt className="text-[#94A3B8]">{k}</dt><dd className="font-mono text-white">{v}</dd>
              </div>
            ))}
          </dl>
          <button onClick={ping} disabled={busy} data-testid="project-ping-btn"
            className="mt-5 w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60" style={{ background: p.color }}>
            {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Testar conexão
          </button>
        </div>
        <div className="panel p-6">
          <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">SOBRE O PROJETO</p>
          <p data-testid="project-description" className="text-sm text-[#CBD5E1] mt-3 whitespace-pre-line">{p.description || "Sem descrição. O master pode adicionar uma em “Editar”."}</p>
        </div>
      </div>

      <div className="panel p-6 xl:col-span-2">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">ÚLTIMAS ATIVIDADES</p>
          <button onClick={() => onGoto("historico")} data-testid="overview-see-history" className="text-xs text-[#A855F7] hover:text-[#C4B5FD]">Ver histórico completo →</button>
        </div>
        <ActivityList items={activity.slice(0, 5)} showProject={false} testId="overview-activity" />
      </div>
    </div>
  );
};

/* ---------------- Domains tab ---------------- */
const ProjectDomains = ({ project, projects, onChange }) => {
  const [items, setItems] = useState([]);
  const [dialog, setDialog] = useState({ open: false, item: null });
  const [toDelete, setToDelete] = useState(null);
  const load = useCallback(() => api.get("/domains", { params: { project: project.slug } }).then((r) => setItems(r.data)), [project.slug]);
  useEffect(() => { load(); }, [load]);

  const save = async (payload) => {
    try {
      if (dialog.item) await api.put(`/domains/${dialog.item.id}`, payload);
      else await api.post("/domains", payload);
      toast.success(dialog.item ? "Domínio atualizado" : "Domínio cadastrado");
      setDialog({ open: false, item: null });
      load(); onChange();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async () => {
    try { await api.delete(`/domains/${toDelete.id}`); toast.success("Domínio removido"); load(); onChange(); } catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };

  return (
    <div className="panel overflow-hidden">
      <div className="p-4 border-b border-[#1D212E] flex items-center justify-between">
        <p className="text-sm text-[#94A3B8]" data-testid="project-domains-count">{items.length} domínios ligados a {project.name}</p>
        <button onClick={() => setDialog({ open: true, item: null })} data-testid="project-add-domain-btn"
          className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm text-white font-medium transition-opacity hover:opacity-90" style={{ background: project.color }}>
          <Plus className="h-4 w-4" /> Novo domínio
        </button>
      </div>
      <DomainTable items={items} projects={projects} onEdit={(item) => setDialog({ open: true, item })} onDelete={setToDelete} />
      <DomainDialog open={dialog.open} initial={dialog.item} projects={projects} defaultProjectIds={[project.id]}
        onOpenChange={(open) => setDialog((s) => ({ ...s, open }))} onSave={save} />
      <ConfirmDialog open={!!toDelete} onCancel={() => setToDelete(null)} onConfirm={remove} title="Remover domínio?">
        <span className="font-mono text-white">{toDelete?.name}</span> será removido permanentemente.
      </ConfirmDialog>
    </div>
  );
};

/* ---------------- Credentials tab ---------------- */
const Credentials = ({ project, isMaster, onChange }) => {
  const [items, setItems] = useState([]);
  const [revealed, setRevealed] = useState({});
  const [dialog, setDialog] = useState({ open: false, item: null });
  const [toDelete, setToDelete] = useState(null);
  const base = `/projects/${project.slug}/credentials`;
  const load = useCallback(() => api.get(base).then((r) => setItems(r.data)), [base]);
  useEffect(() => { load(); }, [load]);

  const fetchValue = async (c) => {
    if (revealed[c.id]) return revealed[c.id];
    const { data } = await api.get(`${base}/${c.id}/reveal`);
    return data.value;
  };
  const toggleReveal = async (c) => {
    if (revealed[c.id]) return setRevealed(({ [c.id]: _, ...rest }) => rest);
    try { const v = await fetchValue(c); setRevealed((r) => ({ ...r, [c.id]: v })); } catch (e) { toast.error(errMsg(e)); }
  };
  const copy = async (c) => {
    try { await navigator.clipboard.writeText(await fetchValue(c)); toast.success(`"${c.label}" copiado`); } catch (e) { toast.error("Não foi possível copiar"); }
  };
  const save = async (payload) => {
    try {
      if (dialog.item) await api.put(`${base}/${dialog.item.id}`, payload);
      else await api.post(base, payload);
      toast.success(dialog.item ? "Credencial atualizada" : "Credencial adicionada");
      if (dialog.item) setRevealed(({ [dialog.item.id]: _, ...rest }) => rest);
      setDialog({ open: false, item: null });
      load(); onChange();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async () => {
    try { await api.delete(`${base}/${toDelete.id}`); toast.success("Credencial removida"); load(); onChange(); } catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };

  return (
    <div className="panel overflow-hidden">
      <div className="p-4 border-b border-[#1D212E] flex flex-wrap gap-3 items-center justify-between">
        <p className="text-sm text-[#94A3B8] flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-[#06B6D4]" /> Valores ficam ocultos. Cada visualização fica registrada no histórico.</p>
        {isMaster && (
          <button onClick={() => setDialog({ open: true, item: null })} data-testid="add-credential-btn"
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm text-white font-medium transition-opacity hover:opacity-90" style={{ background: project.color }}>
            <Plus className="h-4 w-4" /> Nova credencial
          </button>
        )}
      </div>
      <ul className="divide-y divide-[#1D212E]" data-testid="credentials-list">
        {items.map((c) => (
          <li key={c.id} data-testid={`credential-row-${c.id}`} className="flex flex-wrap md:flex-nowrap items-center gap-4 px-5 py-4">
            <span className="font-mono text-[10px] tracking-widest px-2 py-1 rounded text-[#67E8F9] bg-[#06B6D4]/10 w-20 text-center shrink-0">{c.kind.toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white">{c.label}</p>
              <p data-testid={`credential-value-${c.id}`} className="font-mono text-xs text-[#94A3B8] mt-0.5 break-all">{revealed[c.id] ?? c.masked}</p>
            </div>
            <span className="text-xs text-[#475569] shrink-0 hidden lg:block">atualizada {fmtTime(c.updated_at)}</span>
            <div className="flex shrink-0">
              <button onClick={() => toggleReveal(c)} data-testid={`reveal-credential-${c.id}`} title={revealed[c.id] ? "Ocultar" : "Mostrar"} className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1D212E]">
                {revealed[c.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <button onClick={() => copy(c)} data-testid={`copy-credential-${c.id}`} title="Copiar" className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"><Copy className="h-4 w-4" /></button>
              {isMaster && <>
                <button onClick={() => setDialog({ open: true, item: c })} data-testid={`edit-credential-${c.id}`} title="Editar" className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setToDelete(c)} data-testid={`delete-credential-${c.id}`} title="Remover" className="p-2 rounded-lg text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#1D212E]"><Trash2 className="h-4 w-4" /></button>
              </>}
            </div>
          </li>
        ))}
      </ul>
      {items.length === 0 && <p data-testid="credentials-empty" className="p-10 text-center text-sm text-[#64748B]">Nenhuma credencial cadastrada.</p>}
      {!isMaster && <p data-testid="credentials-readonly-note" className="px-5 py-3 text-xs text-[#F59E0B] border-t border-[#1D212E]">Somente o master pode adicionar, editar ou remover credenciais.</p>}
      <CredentialDialog open={dialog.open} initial={dialog.item} onOpenChange={(open) => setDialog((s) => ({ ...s, open }))} onSave={save} />
      <ConfirmDialog open={!!toDelete} onCancel={() => setToDelete(null)} onConfirm={remove} title="Remover credencial?">
        <span className="text-white">{toDelete?.label}</span> será removida deste projeto.
      </ConfirmDialog>
    </div>
  );
};

/* ---------------- Wallets tab ---------------- */
const shortAddr = (a = "") => (a.length > 18 ? `${a.slice(0, 10)}…${a.slice(-6)}` : a);

const Wallets = ({ project, isMaster, onChange }) => {
  const [items, setItems] = useState([]);
  const [dialog, setDialog] = useState({ open: false, item: null });
  const [toDelete, setToDelete] = useState(null);
  const base = `/projects/${project.slug}/wallets`;
  const load = useCallback(() => api.get(base).then((r) => setItems(r.data)), [base]);
  useEffect(() => { load(); }, [load]);

  const copy = async (w) => {
    try { await navigator.clipboard.writeText(w.address); toast.success(`Endereço de "${w.label}" copiado`); }
    catch { toast.error("Não foi possível copiar"); }
  };
  const save = async (payload) => {
    try {
      if (dialog.item) await api.put(`${base}/${dialog.item.id}`, payload);
      else await api.post(base, payload);
      toast.success(dialog.item ? "Carteira atualizada" : "Carteira adicionada");
      setDialog({ open: false, item: null });
      load(); onChange();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async () => {
    try { await api.delete(`${base}/${toDelete.id}`); toast.success("Carteira removida"); load(); onChange(); } catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };

  return (
    <div className="panel overflow-hidden">
      <div className="p-4 border-b border-[#1D212E] flex flex-wrap gap-3 items-center justify-between">
        <p className="text-sm text-[#94A3B8] flex items-center gap-2"><WalletIcon className="h-4 w-4" style={{ color: project.color }} /> Carteiras que você adiciona para acompanhar neste projeto.</p>
        {isMaster && (
          <button onClick={() => setDialog({ open: true, item: null })} data-testid="add-wallet-btn"
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm text-white font-medium transition-opacity hover:opacity-90" style={{ background: project.color }}>
            <Plus className="h-4 w-4" /> Nova carteira
          </button>
        )}
      </div>
      <ul className="divide-y divide-[#1D212E]" data-testid="wallets-list">
        {items.map((w) => (
          <li key={w.id} data-testid={`wallet-row-${w.id}`} className="flex flex-wrap md:flex-nowrap items-center gap-4 px-5 py-4">
            <span className="font-mono text-[10px] tracking-widest px-2 py-1 rounded text-[#C4B5FD] bg-[#8B5CF6]/10 w-24 text-center shrink-0">{w.network.toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white">{w.label}</p>
              <p className="font-mono text-xs text-[#94A3B8] mt-0.5 break-all">{shortAddr(w.address)}</p>
            </div>
            <div className="flex shrink-0">
              <button onClick={() => copy(w)} data-testid={`copy-wallet-${w.id}`} title="Copiar endereço" className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"><Copy className="h-4 w-4" /></button>
              {isMaster && <>
                <button onClick={() => setDialog({ open: true, item: w })} data-testid={`edit-wallet-${w.id}`} title="Editar" className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setToDelete(w)} data-testid={`delete-wallet-${w.id}`} title="Remover" className="p-2 rounded-lg text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#1D212E]"><Trash2 className="h-4 w-4" /></button>
              </>}
            </div>
          </li>
        ))}
      </ul>
      {items.length === 0 && <p data-testid="wallets-empty" className="p-10 text-center text-sm text-[#64748B]">Nenhuma carteira adicionada.</p>}
      {!isMaster && <p className="px-5 py-3 text-xs text-[#F59E0B] border-t border-[#1D212E]">Somente o master pode adicionar, editar ou remover carteiras.</p>}
      <WalletDialog open={dialog.open} initial={dialog.item} onOpenChange={(open) => setDialog((s) => ({ ...s, open }))} onSave={save} />
      <ConfirmDialog open={!!toDelete} onCancel={() => setToDelete(null)} onConfirm={remove} title="Remover carteira?">
        <span className="text-white">{toDelete?.label}</span> será removida deste projeto.
      </ConfirmDialog>
    </div>
  );
};

/* ---------------- Page ---------------- */
export default function ProjectDetail() {
  const { slug } = useParams();
  const { user, logout } = useAuth();
  const isMaster = user?.role === "master";
  const { projects, reload } = useProjects();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("aba") || "visao";
  const [project, setProject] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [activity, setActivity] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/projects/${slug}`);
      setProject(data); setNotFound(false);
      const act = await api.get("/activity", { params: { project: slug, limit: 50 } });
      setActivity(act.data);
    } catch { setNotFound(true); }
  }, [slug]);
  useEffect(() => { setProject(null); load(); }, [load]);

  const refresh = () => { load(); reload(); };
  const goto = (aba) => setParams(aba === "visao" ? {} : { aba }, { replace: true });

  const saveProject = async (payload) => {
    try {
      await api.put(`/projects/${slug}`, payload);
      toast.success("Projeto atualizado");
      setEditOpen(false); refresh();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const deleteProject = async () => {
    try {
      await api.delete(`/projects/${slug}`);
      toast.success(`Projeto ${project.name} removido`);
      await reload(); navigate("/projetos");
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (notFound) return (
    <div className="panel p-12 text-center" data-testid="project-not-found">
      <p className="font-display text-2xl text-white">Projeto não encontrado</p>
      <p className="text-sm text-[#64748B] mt-2">Ele pode ter sido removido ou você não tem acesso.</p>
      <Link to="/projetos" className="inline-block mt-6 text-sm text-[#A855F7]">← Voltar aos projetos</Link>
    </div>
  );
  if (!project) return <div className="py-20 text-center font-mono text-xs tracking-widest text-[#A855F7]">CARREGANDO PROJETO...</div>;

  const p = project;

  return (
    <div className="space-y-8" style={{ "--pc": p.color }}>
      <div className="flex items-center justify-between">
        <Link to="/projetos" data-testid="back-to-projects" className="inline-flex items-center gap-2 text-xs font-mono tracking-widest text-[#64748B] hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> PROJETOS</Link>
        {isMaster && (
          <button onClick={() => setConfirmDelete(true)} data-testid="delete-project-btn" className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-[#FCA5A5] border border-[#EF4444]/30 hover:bg-[#EF4444]/10">
            <Trash2 className="h-3.5 w-3.5" /> Remover projeto
          </button>
        )}
      </div>

      <div className="rise -mt-4">
        <ProjectHeader
          project={p}
          walletsCount={p.wallets_count}
          onAdmin={() => (isMaster ? setEditOpen(true) : toast.info("Apenas o master pode administrar o projeto"))}
          onDomains={() => goto("dominios")}
          onBlock={() => toast.info("BLOCK/IPS: recurso de bloqueio chega em breve")}
          onExit={logout}
          onWallets={() => goto("carteiras")}
          onClicks={() => goto("visao")}
        />
      </div>

      <Tabs value={tab} onValueChange={goto} className="rise" style={{ animationDelay: "140ms" }}>
        <TabsList className="bg-[#0F1117] border border-[#262B3D] mb-6 flex-wrap h-auto">
          <TabsTrigger value="visao" data-testid="project-tab-overview">Visão geral</TabsTrigger>
          <TabsTrigger value="carteiras" data-testid="project-tab-wallets">Carteiras</TabsTrigger>
          <TabsTrigger value="dominios" data-testid="project-tab-domains">Domínios</TabsTrigger>
          <TabsTrigger value="credenciais" data-testid="project-tab-credentials">Credenciais</TabsTrigger>
          <TabsTrigger value="historico" data-testid="project-tab-history">Histórico</TabsTrigger>
        </TabsList>
        <TabsContent value="visao"><Overview project={p} activity={activity} onGoto={goto} /></TabsContent>
        <TabsContent value="carteiras"><Wallets project={p} isMaster={isMaster} onChange={refresh} /></TabsContent>
        <TabsContent value="dominios"><ProjectDomains project={p} projects={projects} onChange={refresh} /></TabsContent>
        <TabsContent value="credenciais"><Credentials project={p} isMaster={isMaster} onChange={refresh} /></TabsContent>
        <TabsContent value="historico">
          <div className="panel p-6" data-testid="project-history">
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">HISTÓRICO DO PROJETO</p>
            <ActivityList items={activity} showProject={false} testId="project-history-list" />
          </div>
        </TabsContent>
      </Tabs>

      <ProjectDialog open={editOpen} onOpenChange={setEditOpen} initial={p} onSave={saveProject} />
      <ConfirmDialog open={confirmDelete} onCancel={() => setConfirmDelete(false)} onConfirm={deleteProject} title={`Remover o projeto ${p.name}?`} confirmLabel="Remover projeto">
        O painel, as credenciais e os vínculos com domínios deste projeto serão apagados. Os domínios continuam cadastrados.
      </ConfirmDialog>
    </div>
  );
}
