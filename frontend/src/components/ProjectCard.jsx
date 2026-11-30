import { Link } from "react-router-dom";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { ArrowUpRight, Plus } from "lucide-react";
import { resolveImage, imageFocus, STATUS_COLOR, wave, exampleMetrics } from "@/lib/projects";

const TEMPLATE_BADGE = {
  operador: { label: "Operador", bg: "bg-cyan-500/10", text: "text-cyan-400" },
  concurso: { label: "Concurso", bg: "bg-amber-500/10", text: "text-amber-400" },
  faturas: { label: "Faturas", bg: "bg-emerald-500/10", text: "text-emerald-400" },
};

export const ProjectCard = ({ project: p, delay = 0 }) => {
  const m = exampleMetrics(p.slug);
  const sc = STATUS_COLOR[p.status] || "#10B981";
  const tb = TEMPLATE_BADGE[p.template] || TEMPLATE_BADGE.operador;
  return (
    <Link to={`/projetos/${p.slug}`} data-testid={`project-card-${p.slug}`}
      className="panel panel-hover relative overflow-hidden rise block group" style={{ animationDelay: `${delay}ms` }}>
      <img src={resolveImage(p.image)} alt="" style={imageFocus(p.image)} className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-25 [mask-image:linear-gradient(to_left,black,transparent)]" />
      <div className="absolute -top-24 -left-24 h-64 w-64 rounded-full blur-3xl opacity-25" style={{ background: p.color }} />
      <div className="relative p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-mono text-[10px] tracking-[0.3em] text-[#64748B]">PROJETO</p>
              <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded ${tb.bg} ${tb.text}`}>{tb.label.toUpperCase()}</span>
            </div>
            <h3 data-testid={`project-card-title-${p.slug}`} className="font-display text-4xl font-bold mt-1 text-white tracking-tight truncate">{p.name}</h3>
            <p className="text-sm text-[#94A3B8] mt-1 truncate">{p.tagline || "Sem descrição curta"}</p>
          </div>
          <span data-testid={`project-status-${p.slug}`} className="shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs border"
            style={{ color: sc, borderColor: `${sc}55`, background: `${sc}15` }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: sc }} /> {p.status}
          </span>
        </div>

        <div className="h-20 -mx-2 mt-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={wave(p.slug)}>
              <defs>
                <linearGradient id={`g-${p.slug}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={p.color} stopOpacity={0.5} />
                  <stop offset="100%" stopColor={p.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke={p.color} strokeWidth={2} fill={`url(#g-${p.slug})`} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-[#1D212E]">
          <Stat label="Domínios" value={`${p.domains_active}/${p.domains_count}`} />
          <Stat label="Credenciais" value={p.credentials_count} />
          <Stat label="Uptime*" value={m.uptime} />
        </div>

        <div className="flex items-center justify-between mt-6">
          <span className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-opacity group-hover:opacity-90" style={{ background: p.color }}>
            Abrir painel <ArrowUpRight className="h-4 w-4" />
          </span>
          <span className="font-mono text-[9px] tracking-widest text-[#475569]">* DADOS DE EXEMPLO</span>
        </div>
      </div>
    </Link>
  );
};

const Stat = ({ label, value }) => (
  <div>
    <p className="font-mono text-[10px] tracking-widest text-[#64748B] uppercase">{label}</p>
    <p className="font-display text-xl font-semibold text-white mt-1">{value}</p>
  </div>
);

export const NewProjectCard = ({ onClick, delay = 0 }) => (
  <button onClick={onClick} data-testid="new-project-card"
    className="rise rounded-[14px] border border-dashed border-[#262B3D] hover:border-[#A855F7]/60 hover:bg-[#9333EA]/5 transition-colors min-h-[300px] grid place-items-center text-center p-8"
    style={{ animationDelay: `${delay}ms` }}>
    <div>
      <div className="mx-auto h-12 w-12 rounded-xl grid place-items-center bg-[#9333EA]/15 text-[#C4B5FD]"><Plus className="h-5 w-5" /></div>
      <p className="font-display text-xl font-semibold text-white mt-4">Novo projeto</p>
      <p className="text-sm text-[#64748B] mt-1">Mesmo modelo de painel, pronto em segundos.</p>
    </div>
  </button>
);
