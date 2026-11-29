import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe, Gauge, FolderKanban, Radio } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useProjects } from "@/context/ProjectsContext";
import { api, IMAGES } from "@/lib/api";
import { ProjectCard, NewProjectCard } from "@/components/ProjectCard";
import { ActivityList } from "@/components/ActivityList";
import { TrafficChart } from "@/components/TrafficChart";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
};

const Kpi = ({ icon: Icon, label, value, sub, id, delay, example }) => (
  <div data-testid={id} className="panel p-5 rise" style={{ animationDelay: `${delay}ms` }}>
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <p className="font-mono text-[10px] tracking-[0.2em] text-[#64748B] uppercase truncate">{label}</p>
      {example ? <span className="font-mono text-[9px] tracking-widest text-[#475569] border border-[#262B3D] rounded px-1.5 py-0.5">EXEMPLO</span> : <Icon className="h-4 w-4 text-[#A855F7]" />}
    </div>
    <p className="font-display text-3xl font-bold text-white mt-3">{value}</p>
    <p className="text-xs text-[#10B981] mt-1">{sub}</p>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const { projects } = useProjects();
  const navigate = useNavigate();
  const [domains, setDomains] = useState([]);
  const [activity, setActivity] = useState([]);
  useEffect(() => {
    api.get("/domains").then((r) => setDomains(r.data));
    api.get("/activity", { params: { limit: 8 } }).then((r) => setActivity(r.data));
  }, []);
  const active = domains.filter((d) => d.active).length;
  const activeProjects = projects.filter((p) => p.status === "Ativo").length;
  const isMaster = user?.role === "master";

  return (
    <div className="space-y-8">
      <section data-testid="dashboard-hero" className="relative overflow-hidden rounded-2xl border border-[#262B3D] min-h-[240px] noise rise">
        <img src={IMAGES.portrait} alt="Donatello" className="absolute right-0 top-0 h-full w-2/3 object-cover object-[50%_18%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090D] via-[#08090D]/85 to-[#08090D]/10" />
        <div className="relative p-8 lg:p-10 max-w-xl">
          <p className="font-mono text-[11px] tracking-[0.3em] text-[#A855F7]">CENTRO DE COMANDO</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-3 leading-tight" data-testid="dashboard-greeting">{greeting()}, {user?.name?.split(" ")[0]}.</h1>
          <p className="text-[#94A3B8] mt-3">Conexões ativas e estáveis. Tudo pronto no laboratório.</p>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi id="kpi-projects" icon={FolderKanban} label="Projetos ativos" value={`${activeProjects}/${projects.length}`} sub="no seu hub" delay={80} />
        <Kpi id="kpi-domains" icon={Globe} label="Domínios ativos" value={`${active}/${domains.length}`} sub="cadastrados no painel" delay={140} />
        <Kpi id="kpi-latency" icon={Gauge} label="Latência média" value="42ms" sub="−6ms nas últimas 24h" delay={200} example />
        <Kpi id="kpi-requests" icon={Radio} label="Requisições" value="2,4M" sub="+12% no mês" delay={260} example />
      </section>

      <TrafficChart />

      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">HUB</p>
            <h2 className="font-display text-2xl font-bold text-white mt-1">Projetos</h2>
          </div>
          <Link to="/projetos" data-testid="dashboard-all-projects" className="text-sm text-[#A855F7] hover:text-[#C4B5FD]">Ver todos →</Link>
        </div>
        <div className="grid lg:grid-cols-2 gap-6" data-testid="dashboard-projects">
          {projects.map((p, i) => <ProjectCard key={p.id} project={p} delay={320 + i * 80} />)}
          {isMaster && projects.length % 2 === 1 && <NewProjectCard onClick={() => navigate("/projetos?novo=1")} delay={320 + projects.length * 80} />}
        </div>
      </section>

      <section className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
        <div className="panel p-6 rise" style={{ animationDelay: "460ms" }} data-testid="activity-feed">
          <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">ATIVIDADE RECENTE</p>
          <ActivityList items={activity} testId="dashboard-activity" />
        </div>
        <Link to="/dominios" data-testid="dashboard-domains-link" className="panel panel-hover relative overflow-hidden min-h-[220px] block rise" style={{ animationDelay: "520ms" }}>
          <img src={IMAGES.city} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/50 to-transparent" />
          <div className="absolute bottom-0 p-6">
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#F59E0B]">REDE</p>
            <p className="font-display text-2xl font-bold text-white mt-1">Gerenciar domínios →</p>
          </div>
        </Link>
      </section>
    </div>
  );
}
