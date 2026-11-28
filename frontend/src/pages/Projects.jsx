import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg, IMAGES } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useProjects } from "@/context/ProjectsContext";
import { ProjectCard, NewProjectCard } from "@/components/ProjectCard";
import { ProjectDialog } from "@/components/ProjectDialog";

export default function Projects() {
  const { user } = useAuth();
  const isMaster = user?.role === "master";
  const { projects, loaded, reload } = useProjects();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (params.get("novo") && isMaster) { setOpen(true); setParams({}, { replace: true }); }
  }, [params, isMaster, setParams]);

  const create = async (payload) => {
    try {
      const { data } = await api.post("/projects", payload);
      toast.success(`Projeto ${data.name} criado`);
      setOpen(false);
      await reload();
      navigate(`/projetos/${data.slug}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const filtered = projects.filter((p) => `${p.name} ${p.tagline}`.toLowerCase().includes(q.toLowerCase().trim()));

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-[#262B3D] noise rise">
        <img src={IMAGES.staff} alt="" className="absolute right-0 top-0 h-full w-2/3 object-cover object-[50%_35%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090D] via-[#08090D]/85 to-[#08090D]/10" />
        <div className="relative p-8 lg:p-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] tracking-[0.3em] text-[#A855F7]">HUB</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-2">Projetos</h1>
            <p className="text-[#94A3B8] mt-2" data-testid="projects-count">{projects.length} {projects.length === 1 ? "projeto conectado" : "projetos conectados"}</p>
          </div>
          {isMaster && (
            <button onClick={() => setOpen(true)} data-testid="create-project-btn"
              className="flex items-center gap-2 rounded-xl px-5 py-3 bg-[#9333EA] hover:bg-[#7E22CE] text-white text-sm font-medium transition-colors shadow-[0_10px_40px_-12px_rgba(147,51,234,0.8)]">
              <Plus className="h-4 w-4" /> Novo projeto
            </button>
          )}
        </div>
      </section>

      <div className="relative max-w-xs rise" style={{ animationDelay: "80ms" }}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
        <input data-testid="project-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar projeto..."
          className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#0F1117] border border-[#262B3D] text-sm outline-none focus:border-[#A855F7]" />
      </div>

      <section className="grid lg:grid-cols-2 gap-6" data-testid="projects-grid">
        {filtered.map((p, i) => <ProjectCard key={p.id} project={p} delay={120 + i * 60} />)}
        {isMaster && !q && <NewProjectCard onClick={() => setOpen(true)} delay={120 + filtered.length * 60} />}
      </section>
      {loaded && filtered.length === 0 && (q || !isMaster) && (
        <p data-testid="projects-empty" className="text-center text-sm text-[#64748B] py-10">
          {q ? "Nenhum projeto encontrado." : "Você ainda não tem acesso a nenhum projeto. Peça ao master para liberar."}
        </p>
      )}

      <ProjectDialog open={open} onOpenChange={setOpen} onSave={create} />
    </div>
  );
}
