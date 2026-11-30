import { useState, useEffect, useCallback, useRef } from "react";
import {
  Users, DollarSign, QrCode, Copy, Download, ArrowDown,
  Search, Trash2, RefreshCw, ChevronDown, Monitor, Smartphone,
  MapPin, TrendingUp, Eye, AlertCircle, BarChart3,
  Clock, Activity, Filter, FileText,
} from "lucide-react";
import { api } from "@/lib/api";

/* ═══════════════════ HELPERS ═══════════════════ */
const fmt = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (d) => d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
const fmtTime = (d) => d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "";

const FLAG_URL = (cc) => cc ? `https://flagcdn.com/20x15/${cc.toLowerCase()}.png` : "";

const STATUS_COLORS = {
  aguardando_pagamento: { bg: "bg-yellow-500/10", text: "text-yellow-400", dot: "bg-yellow-400" },
  pix_gerado: { bg: "bg-blue-500/10", text: "text-blue-400", dot: "bg-blue-400" },
  pix_copiado: { bg: "bg-purple-500/10", text: "text-purple-400", dot: "bg-purple-400" },
  pix_baixado: { bg: "bg-green-500/10", text: "text-green-400", dot: "bg-green-400" },
};

const ACTIVITY_COLORS = {
  acesso: "text-slate-400",
  inscricao: "text-blue-400",
  pix_gerado: "text-purple-400",
  pix_copiado: "text-amber-400",
  pix_baixado: "text-green-400",
};

const ACTIVITY_ICONS = {
  acesso: Eye,
  inscricao: Users,
  pix_gerado: QrCode,
  pix_copiado: Copy,
  pix_baixado: Download,
};

/* ═══════════════════ KPI CARD ═══════════════════ */
const KpiCard = ({ icon: Icon, label, value, sub, color = "#8B5CF6" }) => (
  <div className="bg-[#0F1117] border border-[#1E2330] rounded-xl p-4 flex flex-col gap-1">
    <div className="flex items-center gap-2 text-xs text-[#64748B] uppercase tracking-wider font-mono">
      <Icon className="h-3.5 w-3.5" style={{ color }} /> {label}
    </div>
    <div className="text-2xl font-display font-bold text-white">{value}</div>
    {sub && <div className="text-xs text-[#64748B]">{sub}</div>}
  </div>
);

/* ═══════════════════ FUNNEL ═══════════════════ */
const FUNNEL_COLORS = ["#3B82F6", "#6366F1", "#8B5CF6", "#A855F7", "#22C55E"];
const FunnelChart = ({ data }) => {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="bg-[#0F1117] border border-[#1E2330] rounded-xl p-5">
      <h3 className="text-sm font-mono uppercase tracking-wider text-[#64748B] mb-4 flex items-center gap-2">
        <TrendingUp className="h-4 w-4" /> Funil de conversão
      </h3>
      <div className="space-y-3">
        {data.map((d, i) => (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#CBD5E1]">{d.label}</span>
              <span className="font-mono text-white">
                {d.count} {d.pct !== null && d.pct !== undefined && <span className="text-[#64748B] ml-1">({d.pct}%)</span>}
              </span>
            </div>
            <div className="h-5 bg-[#1E2330] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.max(2, (d.count / max) * 100)}%`, background: FUNNEL_COLORS[i] || FUNNEL_COLORS[0] }}
              />
            </div>
            {d.dropped !== null && d.dropped !== undefined && d.dropped > 0 && (
              <div className="text-[10px] text-red-400/70 ml-1 flex items-center gap-1">
                <ArrowDown className="h-2.5 w-2.5" /> {d.dropped} perdidos
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════════ ACTIVITY FEED ═══════════════════ */
const ActivityFeed = ({ items }) => (
  <div className="bg-[#0F1117] border border-[#1E2330] rounded-xl p-5 max-h-[400px] overflow-y-auto">
    <h3 className="text-sm font-mono uppercase tracking-wider text-[#64748B] mb-4 flex items-center gap-2">
      <Activity className="h-4 w-4" /> Atividade em tempo real
    </h3>
    {(!items || items.length === 0) ? (
      <p className="text-xs text-[#475569] text-center py-8">Nenhuma atividade recente</p>
    ) : (
      <div className="space-y-2">
        {items.map((item, i) => {
          const Ic = ACTIVITY_ICONS[item.type] || Eye;
          const color = ACTIVITY_COLORS[item.type] || "text-slate-400";
          return (
            <div key={i} className="flex items-center gap-3 text-xs py-1.5 border-b border-[#1E2330]/50 last:border-0">
              <Ic className={`h-3.5 w-3.5 shrink-0 ${color}`} />
              <span className={`flex-1 ${color}`}>{item.label}</span>
              {item.location && <span className="text-[#475569] hidden sm:block">{item.location}</span>}
              <span className="text-[#334155] font-mono text-[10px] shrink-0">{fmtTime(item.at)}</span>
            </div>
          );
        })}
      </div>
    )}
  </div>
);

/* ═══════════════════ DEVICE BREAKDOWN ═══════════════════ */
const DeviceBreakdown = ({ data }) => {
  if (!data || data.length === 0) return null;
  return (
    <div className="bg-[#0F1117] border border-[#1E2330] rounded-xl p-5">
      <h3 className="text-sm font-mono uppercase tracking-wider text-[#64748B] mb-4 flex items-center gap-2">
        <Monitor className="h-4 w-4" /> Origem por dispositivo
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#1E2330]">
              <th className="text-left py-2 text-[#64748B] font-mono">Etapa</th>
              <th className="text-center py-2 text-[#64748B] font-mono flex items-center justify-center gap-1"><Monitor className="h-3 w-3" /> Desktop</th>
              <th className="text-center py-2 text-[#64748B] font-mono"><span className="flex items-center justify-center gap-1"><Smartphone className="h-3 w-3" /> Mobile</span></th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i} className="border-b border-[#1E2330]/30">
                <td className="py-2 text-[#CBD5E1]">{d.label}</td>
                <td className="py-2 text-center font-mono text-white">{d.desktop}</td>
                <td className="py-2 text-center font-mono text-white">{d.mobile}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ═══════════════════ TOP LOCATIONS ═══════════════════ */
const TopLocations = ({ data }) => {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="bg-[#0F1117] border border-[#1E2330] rounded-xl p-5">
      <h3 className="text-sm font-mono uppercase tracking-wider text-[#64748B] mb-4 flex items-center gap-2">
        <MapPin className="h-4 w-4" /> Top Localizações
      </h3>
      <div className="space-y-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-3 text-xs">
            <span className="w-5 text-center font-mono text-[#475569]">{i + 1}</span>
            <span className="flex-1 text-[#CBD5E1]">{d.city}{d.region ? `, ${d.region}` : ""}</span>
            <div className="w-20 h-1.5 bg-[#1E2330] rounded-full overflow-hidden">
              <div className="h-full bg-violet-500 rounded-full" style={{ width: `${(d.count / max) * 100}%` }} />
            </div>
            <span className="font-mono text-white w-8 text-right">{d.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════════ CANDIDATES TABLE ═══════════════════ */
const DATE_FILTERS = [
  { key: "all", label: "Todas" },
  { key: "today", label: "Hoje" },
  { key: "yesterday", label: "Ontem" },
  { key: "7d", label: "7 dias" },
];

const STATUS_FILTERS = [
  { key: "all", label: "Todos" },
  { key: "aguardando_pagamento", label: "Aguardando" },
  { key: "pix_gerado", label: "PIX gerado" },
  { key: "pix_copiado", label: "PIX copiado" },
  { key: "pix_baixado", label: "PIX baixado" },
];

const CandidatesTable = ({ slug, refreshTrigger }) => {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== "all") params.status = statusFilter;
      if (dateFilter !== "all") {
        const now = new Date();
        if (dateFilter === "today") params.date_from = now.toISOString().slice(0, 10);
        if (dateFilter === "yesterday") {
          const y = new Date(now); y.setDate(y.getDate() - 1);
          params.date_from = y.toISOString().slice(0, 10);
          params.date_to = y.toISOString().slice(0, 10);
        }
        if (dateFilter === "7d") {
          const d = new Date(now); d.setDate(d.getDate() - 7);
          params.date_from = d.toISOString().slice(0, 10);
        }
      }
      if (search) params.q = search;
      const { data } = await api.get(`/projects/${slug}/candidates`, { params });
      setCandidates(data);
    } catch (err) {
      console.error("Erro ao carregar candidatos:", err);
    }
    setLoading(false);
  }, [slug, dateFilter, statusFilter, search]);

  useEffect(() => { fetchCandidates(); }, [fetchCandidates, refreshTrigger]);

  const deleteCandidate = async (id) => {
    if (!window.confirm("Remover este candidato?")) return;
    await api.delete(`/projects/${slug}/candidates/${id}`);
    fetchCandidates();
  };

  const downloadTxt = () => {
    if (candidates.length === 0) return alert("Nenhum candidato para exportar.");
    const ts = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
    let txt = `════════════════════════════════════════════════════════\n`;
    txt += `  DONAS API PANEL — INSCRIÇÕES DO CONCURSO\n`;
    txt += `════════════════════════════════════════════════════════\n`;
    txt += `  Projeto:    ${slug}\n`;
    txt += `  Exportado:  ${ts} (BRT)\n`;
    txt += `  Total:      ${candidates.length} candidato(s)\n`;
    txt += `════════════════════════════════════════════════════════\n\n`;
    candidates.forEach((c, i) => {
      txt += `┌─── Candidato ${i + 1} ───────────────────────────────────\n`;
      txt += `│  Nome:         ${c.name || "—"}\n`;
      txt += `│  CPF:          ${c.cpf || "—"}\n`;
      txt += `│  Cargo:        ${c.cargo || "—"}\n`;
      txt += `│  Valor:        ${fmt(c.value)}\n`;
      txt += `│  Status:       ${c.status_label || c.status}\n`;
      txt += `│  Dispositivo:  ${c.device || "—"}\n`;
      txt += `│  IP:           ${c.ip || "—"}\n`;
      txt += `│  Localização:  ${[c.city, c.region, c.country].filter(Boolean).join(", ") || "—"}\n`;
      txt += `│  Inscrito em:  ${fmtDate(c.created_at)}\n`;
      txt += `└────────────────────────────────────────────────────\n\n`;
    });
    const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `${slug}-inscricoes-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-[#0F1117] border border-[#1E2330] rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-mono uppercase tracking-wider text-[#64748B] flex items-center gap-2">
          <FileText className="h-4 w-4" /> Inscrições
          <span className="text-white font-bold ml-1">{candidates.length}</span>
        </h3>
        <div className="flex items-center gap-2">
          <button onClick={downloadTxt} className="flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-white px-3 py-1.5 bg-[#1E2330] rounded-lg transition">
            <Download className="h-3.5 w-3.5" /> Baixar dados
          </button>
          <button onClick={fetchCandidates} className="flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-white px-3 py-1.5 bg-[#1E2330] rounded-lg transition">
            <RefreshCw className="h-3.5 w-3.5" /> Atualizar
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por nome ou CPF..."
            className="w-full bg-[#08090D] border border-[#1E2330] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-[#334155] focus:outline-none focus:ring-1 focus:ring-violet-500/40"
          />
        </div>
        <div className="flex items-center gap-1 bg-[#08090D] rounded-lg border border-[#1E2330] p-0.5">
          {DATE_FILTERS.map(f => (
            <button key={f.key} onClick={() => setDateFilter(f.key)}
              className={`text-[10px] px-2.5 py-1 rounded-md transition font-mono ${dateFilter === f.key ? "bg-violet-600 text-white" : "text-[#64748B] hover:text-white"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 bg-[#08090D] rounded-lg border border-[#1E2330] p-0.5">
          {STATUS_FILTERS.map(f => (
            <button key={f.key} onClick={() => setStatusFilter(f.key)}
              className={`text-[10px] px-2.5 py-1 rounded-md transition font-mono ${statusFilter === f.key ? "bg-violet-600 text-white" : "text-[#64748B] hover:text-white"}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#1E2330]">
              <th className="text-left py-2.5 text-[#64748B] font-mono uppercase tracking-wider">Candidato</th>
              <th className="text-left py-2.5 text-[#64748B] font-mono uppercase tracking-wider hidden md:table-cell">CPF</th>
              <th className="text-center py-2.5 text-[#64748B] font-mono uppercase tracking-wider hidden lg:table-cell">Dispositivo</th>
              <th className="text-right py-2.5 text-[#64748B] font-mono uppercase tracking-wider">Valor</th>
              <th className="text-center py-2.5 text-[#64748B] font-mono uppercase tracking-wider">Status</th>
              <th className="text-right py-2.5 text-[#64748B] font-mono uppercase tracking-wider hidden sm:table-cell">Data</th>
              <th className="text-center py-2.5 text-[#64748B] font-mono uppercase tracking-wider w-20">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-[#475569]">Carregando...</td></tr>
            ) : candidates.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-[#475569]">Nenhuma inscrição encontrada</td></tr>
            ) : (
              candidates.map((c) => {
                const sc = STATUS_COLORS[c.status] || STATUS_COLORS.aguardando_pagamento;
                return (
                  <tr key={c.id} className="border-b border-[#1E2330]/30 hover:bg-[#1E2330]/20 transition">
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        {c.country_code && <img src={FLAG_URL(c.country_code)} alt="" className="h-3 w-auto" />}
                        <div>
                          <div className="text-white font-medium">{c.name || "Sem nome"}</div>
                          {c.cargo && <div className="text-[10px] text-[#64748B]">{c.cargo}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 font-mono text-[#94A3B8] hidden md:table-cell">{c.cpf || "—"}</td>
                    <td className="py-2.5 text-center hidden lg:table-cell">
                      {(c.device || "").toLowerCase() === "mobile" ? (
                        <Smartphone className="h-3.5 w-3.5 text-[#64748B] mx-auto" />
                      ) : (
                        <Monitor className="h-3.5 w-3.5 text-[#64748B] mx-auto" />
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono text-white">{fmt(c.value)}</td>
                    <td className="py-2.5 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono ${sc.bg} ${sc.text}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${sc.dot}`} />
                        {c.status_label}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono text-[#64748B] hidden sm:table-cell">{fmtDate(c.created_at)}</td>
                    <td className="py-2.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => deleteCandidate(c.id)} title="Remover" className="p-1 rounded hover:bg-red-500/10 text-[#475569] hover:text-red-400 transition">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ═══════════════════ MAIN CONCURSO DETAIL ═══════════════════ */
const TABS = [
  { key: "dashboard", label: "Dashboard", icon: BarChart3 },
  { key: "inscricoes", label: "Inscrições", icon: FileText },
  { key: "analytics", label: "Analytics", icon: TrendingUp },
];

export function ConcursoDetail({ project }) {
  const [tab, setTab] = useState("dashboard");
  const [dash, setDash] = useState(null);
  const [activity, setActivity] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const intervalRef = useRef(null);

  const slug = project.slug;

  const fetchDashboard = useCallback(async () => {
    try {
      const [dashRes, actRes] = await Promise.all([
        api.get(`/projects/${slug}/concurso/dashboard`),
        api.get(`/projects/${slug}/concurso/activity?limit=25`),
      ]);
      setDash(dashRes.data);
      setActivity(actRes.data);
    } catch (err) { console.error("Dashboard error:", err); }
    setLoading(false);
  }, [slug]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const { data } = await api.get(`/projects/${slug}/concurso/analytics`);
      setAnalytics(data);
    } catch (err) { console.error("Analytics error:", err); }
  }, [slug]);

  useEffect(() => {
    fetchDashboard();
    intervalRef.current = setInterval(fetchDashboard, 15000);
    return () => clearInterval(intervalRef.current);
  }, [fetchDashboard]);

  useEffect(() => {
    if (tab === "analytics") fetchAnalytics();
  }, [tab, fetchAnalytics]);

  const refreshAll = () => {
    fetchDashboard();
    setRefreshKey(k => k + 1);
    if (tab === "analytics") fetchAnalytics();
  };

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex items-center justify-between gap-3 bg-[#0F1117] border border-[#1E2330] rounded-xl p-1.5">
        <div className="flex items-center gap-1">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-mono transition ${tab === t.key ? "bg-violet-600 text-white" : "text-[#64748B] hover:text-white hover:bg-[#1E2330]"}`}>
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>
        <button onClick={refreshAll} className="p-2 rounded-lg text-[#64748B] hover:text-white hover:bg-[#1E2330] transition" title="Atualizar">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* TAB: Dashboard */}
      {tab === "dashboard" && (
        <div className="space-y-4">
          {/* KPIs */}
          {dash && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <KpiCard icon={Eye} label="Acessos" value={dash.acessos} color="#3B82F6" />
              <KpiCard icon={Users} label="Inscrições" value={dash.inscricoes} sub={`${dash.conversions.insc_pix}% geram PIX`} color="#6366F1" />
              <KpiCard icon={DollarSign} label="Valor total gerado" value={fmt(dash.valor_total)} sub={`${dash.pix_gerado_count} PIX`} color="#8B5CF6" />
              <KpiCard icon={Copy} label="PIX copiados" value={fmt(dash.valor_copiado)} sub={`${dash.pix_copiado_count} cópias`} color="#A855F7" />
              <KpiCard icon={Download} label="PIX baixados" value={fmt(dash.valor_baixado)} sub={`${dash.pix_baixado_count} downloads`} color="#22C55E" />
            </div>
          )}

          {/* Funnel + Activity */}
          <div className="grid lg:grid-cols-2 gap-4">
            {dash && <FunnelChart data={dash.funnel} />}
            <ActivityFeed items={activity} />
          </div>
        </div>
      )}

      {/* TAB: Inscrições */}
      {tab === "inscricoes" && (
        <CandidatesTable slug={slug} refreshTrigger={refreshKey} />
      )}

      {/* TAB: Analytics */}
      {tab === "analytics" && analytics && (
        <div className="grid lg:grid-cols-2 gap-4">
          <DeviceBreakdown data={analytics.device_breakdown} />
          <TopLocations data={analytics.top_locations} />
        </div>
      )}
    </div>
  );
}
