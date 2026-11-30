import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2, Plus, Eye, EyeOff, Copy, ShieldAlert, Wallet as WalletIcon } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useProjects } from "@/context/ProjectsContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtTime } from "@/lib/projects";
import { ProjectDialog } from "@/components/ProjectDialog";
import { ProjectHeader } from "@/components/ProjectHeader";
import { DomainDialog } from "@/components/DomainDialog";
import { DomainTable } from "@/components/DomainTable";
import { CredentialDialog } from "@/components/CredentialDialog";
import { WalletDialog } from "@/components/WalletDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { VisitorsModal, ClicksModal, DataModal, BlockModal } from "@/components/TrackingModals";
import { VisitorFeed } from "@/components/VisitorFeed";
import ConcursoDetail from "@/components/ConcursoDetail";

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
  const [panel, setPanel] = useState(null);
  const [modal, setModal] = useState(null); // visitors | clicks | data | block
  const [visitorFilter, setVisitorFilter] = useState("all");
  const [toClear, setToClear] = useState(null);
  const [liveKey, setLiveKey] = useState(0);
  const [project, setProject] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/projects/${slug}`);
      setProject(data); setNotFound(false);
    } catch { setNotFound(true); }
  }, [slug]);
  useEffect(() => { setProject(null); load(); }, [load]);

  const refresh = () => { load(); reload(); };

  const bumpLive = () => setLiveKey((k) => k + 1);
  const clearTracking = async () => {
    const kind = toClear;
    setToClear(null);
    try {
      const { data } = await api.delete(`/projects/${slug}/tracking/${kind}`);
      toast.success(`${data.deleted} ${kind === "clicks" ? "click(s)" : "dado(s)"} removido(s)`);
      bumpLive();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const modalProps = (key) => ({ open: modal === key, onOpenChange: (o) => !o && setModal(null), project: project, onChange: bumpLive });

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
    <div className="space-y-4" style={{ "--pc": p.color }}>
      <div className="flex items-center justify-between">
        <Link to="/projetos" data-testid="back-to-projects" className="inline-flex items-center gap-2 text-xs font-mono tracking-widest text-[#64748B] hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> PROJETOS</Link>
        {isMaster && (
          <button onClick={() => setConfirmDelete(true)} data-testid="delete-project-btn" className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-[#FCA5A5] border border-[#EF4444]/30 hover:bg-[#EF4444]/10">
            <Trash2 className="h-3.5 w-3.5" /> Remover projeto
          </button>
        )}
      </div>

      <div className="rise">
        <ProjectHeader
          project={p}
          isMaster={isMaster}
          refreshKey={liveKey}
          onAdmin={() => (isMaster ? setEditOpen(true) : toast.info("Apenas o master pode administrar o projeto"))}
          onDomains={() => setPanel("dominios")}
          onBlock={() => setModal("block")}
          onExit={logout}
          onWallets={() => setPanel("carteiras")}
          onClicks={() => setModal("clicks")}
          onData={() => setModal("data")}
          onVisitors={(f) => { setVisitorFilter(f); setModal("visitors"); }}
          onClear={setToClear}
        />
      </div>

      {/* Feed profissional de visitantes OU layout do concurso */}
      <div className="rise">
        {p.template === "concurso" ? (
          <ConcursoDetail project={p} isMaster={isMaster} />
        ) : (
          <VisitorFeed project={p} refreshKey={liveKey} isMaster={isMaster} />
        )}
      </div>

      <Dialog open={!!panel} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent className="max-w-5xl bg-[#0B0D14] border-[#262B3D] text-white max-h-[85vh] overflow-y-auto" data-testid={`project-${panel || "none"}-modal`}>
          <DialogHeader>
            <DialogTitle className="font-display">{panel === "dominios" ? "Domínios" : "Carteiras"} · {p.name}</DialogTitle>
          </DialogHeader>
          {panel === "carteiras" && <Wallets project={p} isMaster={isMaster} onChange={refresh} />}
          {panel === "dominios" && <ProjectDomains project={p} projects={projects} onChange={refresh} />}
        </DialogContent>
      </Dialog>

      <VisitorsModal {...modalProps("visitors")} initialFilter={visitorFilter} />
      <ClicksModal {...modalProps("clicks")} />
      <DataModal {...modalProps("data")} />
      <BlockModal {...modalProps("block")} />
      <ConfirmDialog open={!!toClear} onCancel={() => setToClear(null)} onConfirm={clearTracking}
        title={toClear === "clicks" ? "Limpar todos os clicks?" : "Limpar todos os dados recebidos?"} confirmLabel="Limpar">
        Isso apaga {toClear === "clicks" ? "o histórico de clicks" : "os dados recebidos"} deste projeto. Não dá para desfazer.
      </ConfirmDialog>
      <ProjectDialog open={editOpen} onOpenChange={setEditOpen} initial={p} onSave={saveProject} />
      <ConfirmDialog open={confirmDelete} onCancel={() => setConfirmDelete(false)} onConfirm={deleteProject} title={`Remover o projeto ${p.name}?`} confirmLabel="Remover projeto">
        O painel, as credenciais e os vínculos com domínios deste projeto serão apagados. Os domínios continuam cadastrados.
      </ConfirmDialog>
    </div>
  );
}
