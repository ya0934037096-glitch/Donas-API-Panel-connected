import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg, IMAGES } from "@/lib/api";
import { DomainDialog } from "@/components/DomainDialog";
import { DomainTable } from "@/components/DomainTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useProjects } from "@/context/ProjectsContext";

export default function Domains() {
  const { projects, reload: reloadProjects } = useProjects();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [dialog, setDialog] = useState({ open: false, item: null });
  const [toDelete, setToDelete] = useState(null);

  const load = () => api.get("/domains").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const save = async (payload) => {
    try {
      if (dialog.item) await api.put(`/domains/${dialog.item.id}`, payload);
      else await api.post("/domains", payload);
      toast.success(dialog.item ? "Domínio atualizado" : "Domínio cadastrado");
      setDialog({ open: false, item: null });
      load(); reloadProjects();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async () => {
    try {
      await api.delete(`/domains/${toDelete.id}`);
      toast.success("Domínio removido");
      load(); reloadProjects();
    } catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };

  const filtered = items.filter((d) => d.name.includes(q.toLowerCase().trim()) && (filter === "all" || (filter === "none" ? d.project_ids.length === 0 : d.project_ids.includes(filter))));
  const chip = (active) => `px-3 py-1.5 rounded-lg text-xs font-mono tracking-wider border transition ${active ? "text-white border-[#A855F7]/60 bg-[#9333EA]/15" : "text-[#64748B] border-[#262B3D] hover:text-white"}`;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-[#262B3D] noise rise">
        <img src={IMAGES.city} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090D] via-[#08090D]/80 to-transparent" />
        <div className="relative p-8 lg:p-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] tracking-[0.3em] text-[#F59E0B]">REDE</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-2">Domínios</h1>
            <p className="text-[#94A3B8] mt-2" data-testid="domains-count">{items.length} domínios cadastrados</p>
          </div>
          <button onClick={() => setDialog({ open: true, item: null })} data-testid="create-domain-btn"
            className="flex items-center gap-2 rounded-xl px-5 py-3 bg-[#9333EA] hover:bg-[#7E22CE] text-white text-sm font-medium transition-colors shadow-[0_10px_40px_-12px_rgba(147,51,234,0.8)]">
            <Plus className="h-4 w-4" /> Novo domínio
          </button>
        </div>
      </section>

      <div className="panel overflow-hidden rise" style={{ animationDelay: "120ms" }}>
        <div className="p-4 border-b border-[#1D212E] flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
            <input data-testid="domain-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar domínio..."
              className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08090D] border border-[#262B3D] text-sm outline-none focus:border-[#A855F7]" />
          </div>
          <div className="flex flex-wrap gap-2" data-testid="domain-project-filter">
            <button onClick={() => setFilter("all")} data-testid="filter-all" className={chip(filter === "all")}>Todos</button>
            {projects.map((p) => (
              <button key={p.id} onClick={() => setFilter(p.id)} data-testid={`filter-${p.slug}`} className={chip(filter === p.id)}>
                <span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: p.color }} />{p.name}
              </button>
            ))}
            <button onClick={() => setFilter("none")} data-testid="filter-none" className={chip(filter === "none")}>Sem projeto</button>
          </div>
        </div>
        <DomainTable items={filtered} projects={projects} onEdit={(item) => setDialog({ open: true, item })} onDelete={setToDelete} />
      </div>

      <DomainDialog open={dialog.open} initial={dialog.item} projects={projects} onOpenChange={(open) => setDialog((s) => ({ ...s, open }))} onSave={save} />
      <ConfirmDialog open={!!toDelete} onCancel={() => setToDelete(null)} onConfirm={remove} title="Remover domínio?">
        <span className="font-mono text-white">{toDelete?.name}</span> será removido permanentemente.
      </ConfirmDialog>
    </div>
  );
}
