import { useState, useEffect, useCallback } from "react";
import {
  BarChart3, Users, TrendingUp, Eye, Download, RefreshCw, Trash2,
  Search, Monitor, Smartphone, X, FileText, Settings, ChevronDown,
  DollarSign, QrCode, Copy, Send, Zap, MessageCircle, Save,
  CheckCircle, AlertCircle, Info, ExternalLink, ClipboardList,
} from "lucide-react";
import { api } from "@/lib/api";

/* ═══════════════════════════════════════════════════════════════
   CONCURSO DETAIL — 5 abas: Dashboard, Inscrições, Documentos, Analytics, Configurações
   ═══════════════════════════════════════════════════════════════ */

const STATUS_COLORS = {
  aguardando_pagamento: "bg-yellow-100 text-yellow-800 border-yellow-300",
  pix_gerado: "bg-purple-100 text-purple-800 border-purple-300",
  pix_copiado: "bg-orange-100 text-orange-800 border-orange-300",
  pix_baixado: "bg-green-100 text-green-800 border-green-300",
};
const STATUS_LABELS = {
  aguardando_pagamento: "Aguardando pagamento",
  pix_gerado: "PIX gerado",
  pix_copiado: "PIX copiado",
  pix_baixado: "PIX baixado",
};

const fmtBRL = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return dt.toLocaleDateString("pt-BR") + ", " + dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
};
const todayStr = () => new Date().toISOString().slice(0, 10);
const yesterdayStr = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); };
const weekAgoStr = () => { const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().slice(0, 10); };

/* ─── Tab button ─── */
function TabBtn({ active, icon: Icon, label, onClick, color }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all
        ${active ? `text-white shadow-md` : "text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"}`}
      style={active ? { background: color || "#8B5CF6" } : {}}>
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

/* ═══════ MAIN COMPONENT ═══════ */
export default function ConcursoDetail({ project, isMaster }) {
  const slug = project.slug;
  const color = project.color || "#F59E0B";
  const [tab, setTab] = useState("inscricoes");

  return (
    <div className="space-y-3">
      {/* Tab bar */}
      <div className="panel flex items-center gap-1 px-3 py-2 overflow-x-auto">
        <TabBtn active={tab === "dashboard"} icon={BarChart3} label="Dashboard" onClick={() => setTab("dashboard")} color={color} />
        <TabBtn active={tab === "inscricoes"} icon={ClipboardList} label="Inscrições" onClick={() => setTab("inscricoes")} color={color} />
        <TabBtn active={tab === "documentos"} icon={FileText} label="Documentos" onClick={() => setTab("documentos")} color={color} />
        <TabBtn active={tab === "analytics"} icon={TrendingUp} label="Analytics" onClick={() => setTab("analytics")} color={color} />
        <TabBtn active={tab === "config"} icon={Settings} label="Configurações" onClick={() => setTab("config")} color={color} />
        <div className="ml-auto">
          <button onClick={() => setTab(tab)} className="p-1.5 text-[#64748B] hover:text-white rounded-lg hover:bg-[#1D212E]">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {tab === "dashboard" && <DashboardTab slug={slug} color={color} />}
      {tab === "inscricoes" && <InscricoesTab slug={slug} color={color} isMaster={isMaster} />}
      {tab === "documentos" && <DocumentosTab slug={slug} color={color} />}
      {tab === "analytics" && <AnalyticsTab slug={slug} color={color} />}
      {tab === "config" && <ConfigTab slug={slug} color={color} />}
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 1 — DASHBOARD
   ═══════════════════════════════════════ */
function DashboardTab({ slug, color }) {
  const [d, setD] = useState(null);
  const [act, setAct] = useState([]);
  useEffect(() => {
    const load = async () => {
      try {
        const [dr, ar] = await Promise.all([
          api.get(`/projects/${slug}/concurso/dashboard`),
          api.get(`/projects/${slug}/concurso/activity?limit=15`),
        ]);
        setD(dr.data); setAct(ar.data);
      } catch (e) { console.error(e); }
    };
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [slug]);
  if (!d) return <div className="panel p-6 text-center text-[#64748B]">Carregando...</div>;
  return (
    <div className="space-y-3">
      {/* KPI cards */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        {[
          { label: "ACESSOS", val: d.acessos, sub: "Usuários únicos", icon: Eye, border: "#3B82F6" },
          { label: "INSCRIÇÕES", val: d.inscricoes, sub: "Candidatos cadastrados", icon: Users, border: "#6366F1" },
          { label: "VALOR TOTAL GERADO", val: fmtBRL(d.valor_total), sub: `${d.pix_gerado_count} PIX gerado(s)`, icon: DollarSign, border: "#8B5CF6" },
          { label: "PIX COPIADOS", val: fmtBRL(d.valor_copiado), sub: `${d.pix_copiado_count} pix copiados`, icon: Copy, border: "#F59E0B" },
          { label: "PIX BAIXADOS", val: fmtBRL(d.valor_baixado), sub: `${d.pix_baixado_count} comprovantes baixados`, icon: Download, border: "#22C55E" },
        ].map((c, i) => (
          <div key={i} className="panel p-4 relative overflow-hidden" style={{ borderBottom: `3px solid ${c.border}` }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono tracking-widest text-[#94A3B8]">{c.label}</span>
              <c.icon className="h-4 w-4 text-[#475569]" />
            </div>
            <p className="text-2xl font-bold text-white">{c.val}</p>
            <p className="text-[11px] text-[#64748B] mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Funnel + Activity */}
      <div className="grid xl:grid-cols-2 gap-3">
        <div className="panel p-4">
          <h3 className="text-xs font-mono tracking-widest text-[#94A3B8] mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" style={{ color }} /> FUNIL DE CONVERSÃO
          </h3>
          <div className="space-y-2">
            {d.funnel.map((f, i) => {
              const max = Math.max(...d.funnel.map(x => x.count), 1);
              const colors = ["#3B82F6", "#6366F1", "#8B5CF6", "#A855F7", "#22C55E"];
              return (
                <div key={i}>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-[#CBD5E1]">{f.label}</span>
                    <span className="font-mono text-white">{f.count} {f.pct != null && <span className="text-[#64748B]">({f.pct}%)</span>}</span>
                  </div>
                  <div className="h-3 bg-[#1E2330] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(3, (f.count / max) * 100)}%`, background: colors[i] }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-[#1E2330] flex gap-6 text-[11px]">
            <span className="text-[#64748B]">Conversão geral: <span className="font-mono font-bold text-white">{d.conversions.geral}%</span></span>
            <span className="text-[#64748B]">Inscrição → PIX: <span className="font-mono font-bold text-white">{d.conversions.insc_pix}%</span></span>
          </div>
        </div>

        <div className="panel p-4">
          <h3 className="text-xs font-mono tracking-widest text-[#94A3B8] mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4" style={{ color }} /> ÚLTIMAS ATIVIDADES
          </h3>
          {act.length === 0 ? <p className="text-[#64748B] text-sm py-6 text-center">Nenhuma atividade ainda</p> : (
            <ul className="space-y-1 max-h-[260px] overflow-y-auto pr-1">
              {act.map((a, i) => {
                const icons = { acesso: Eye, inscricao: Users, pix_gerado: QrCode, pix_copiado: Copy, pix_baixado: Download };
                const cls = { acesso: "text-slate-400", inscricao: "text-blue-400", pix_gerado: "text-purple-400", pix_copiado: "text-amber-400", pix_baixado: "text-green-400" };
                const Ic = icons[a.type] || Eye;
                return (
                  <li key={i} className="flex items-center gap-2 text-[11px] py-1.5 border-b border-[#1E2330]/30 last:border-0">
                    <Ic className={`h-3 w-3 shrink-0 ${cls[a.type] || "text-slate-400"}`} />
                    <span className="flex-1 truncate text-[#CBD5E1]">{a.label}</span>
                    <span className="text-[9px] font-mono text-[#475569] shrink-0">{fmtDate(a.at)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 2 — INSCRIÇÕES (melhorada)
   ═══════════════════════════════════════ */
function InscricoesTab({ slug, color, isMaster }) {
  const [dash, setDash] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [datePreset, setDatePreset] = useState("todas");
  const [selected, setSelected] = useState(null); // candidate detail modal
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (statusFilter) params.set("status", statusFilter);
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo) params.set("date_to", dateTo);
      const [dr, cr] = await Promise.all([
        api.get(`/projects/${slug}/concurso/dashboard`),
        api.get(`/projects/${slug}/candidates?${params}`),
      ]);
      setDash(dr.data);
      setCandidates(cr.data);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [slug, search, statusFilter, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);

  const applyPreset = (preset) => {
    setDatePreset(preset);
    if (preset === "hoje") { setDateFrom(todayStr()); setDateTo(todayStr()); }
    else if (preset === "ontem") { setDateFrom(yesterdayStr()); setDateTo(yesterdayStr()); }
    else if (preset === "7dias") { setDateFrom(weekAgoStr()); setDateTo(todayStr()); }
    else { setDateFrom(""); setDateTo(""); }
  };

  const handleClear = async () => {
    if (!window.confirm("Tem certeza que deseja limpar TODAS as inscrições? Essa ação não pode ser desfeita.")) return;
    setClearing(true);
    try { await api.delete(`/projects/${slug}/candidates`); await load(); } catch (e) { alert("Erro ao limpar inscrições"); }
    setClearing(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Excluir esta inscrição?")) return;
    try { await api.delete(`/projects/${slug}/candidates/${id}`); await load(); } catch (e) { alert("Erro ao excluir"); }
  };

  const downloadCSV = () => {
    const header = "Nome,CPF,Cargo,E-mail,Dispositivo,Valor,Status,Data\n";
    const rows = candidates.map(c => `"${c.name}","${c.cpf}","${c.cargo}","${c.email || ""}","${c.device}","${c.value}","${c.status_label}","${c.created_at}"`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `inscricoes_${slug}.csv`; a.click();
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Inscrições</h2>
            <p className="text-[11px] text-[#64748B]">Candidatos que efetivaram uma inscrição em algum concurso.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={downloadCSV} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#334155] text-[#CBD5E1] text-xs hover:bg-[#1D212E]">
              <Download className="h-3.5 w-3.5" /> Baixar dados
            </button>
            {isMaster && (
              <button onClick={handleClear} disabled={clearing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 text-xs hover:bg-red-500/10">
                <Trash2 className="h-3.5 w-3.5" /> {clearing ? "Limpando..." : "Limpar inscrições"}
              </button>
            )}
            <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#334155] text-[#CBD5E1] text-xs hover:bg-[#1D212E]">
              <RefreshCw className="h-3.5 w-3.5" /> Atualizar
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        {dash && (
          <div className="grid grid-cols-2 xl:grid-cols-5 gap-3 mt-4">
            {[
              { label: "ACESSOS", val: dash.acessos, sub: "Usuários únicos", border: "#3B82F6", icon: Eye },
              { label: "TOTAL DE INSCRIÇÕES", val: dash.inscricoes, sub: "Candidatos cadastrados", border: "#6366F1", icon: ClipboardList },
              { label: "VALOR TOTAL GERADO", val: fmtBRL(dash.valor_total), sub: `${dash.pix_gerado_count} PIX gerado(s)`, border: "#8B5CF6", icon: DollarSign },
              { label: "PIX COPIADOS", val: fmtBRL(dash.valor_copiado), sub: `${dash.pix_copiado_count} pix copiados`, border: "#F59E0B", icon: Copy },
              { label: "PIX BAIXADOS", val: fmtBRL(dash.valor_baixado), sub: `${dash.pix_baixado_count} comprovantes baixados`, border: "#22C55E", icon: Download },
            ].map((c, i) => (
              <div key={i} className="bg-[#0D1117] rounded-xl p-3 border border-[#1E2330]" style={{ borderBottom: `3px solid ${c.border}` }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-mono tracking-widest text-[#94A3B8]">{c.label}</span>
                  <c.icon className="h-3.5 w-3.5 text-[#475569]" />
                </div>
                <p className="text-xl font-bold text-white">{c.val}</p>
                <p className="text-[10px] text-[#64748B]">{c.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-[#64748B] font-mono">DATA:</span>
            <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setDatePreset(""); }}
              className="bg-[#0D1117] border border-[#334155] rounded-lg px-2 py-1 text-white text-xs" />
            <span className="text-[#475569]">até</span>
            <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setDatePreset(""); }}
              className="bg-[#0D1117] border border-[#334155] rounded-lg px-2 py-1 text-white text-xs" />
          </div>
          <div className="flex gap-1">
            {[["hoje", "Hoje"], ["ontem", "Ontem"], ["7dias", "7 dias"], ["todas", "Todas"]].map(([k, l]) => (
              <button key={k} onClick={() => applyPreset(k)}
                className={`px-2.5 py-1 rounded-full text-[11px] ${datePreset === k ? "bg-[#334155] text-white" : "text-[#64748B] hover:text-white"}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[11px] text-[#64748B] font-mono">STATUS:</span>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="bg-[#0D1117] border border-[#334155] rounded-lg px-2 py-1 text-white text-xs min-w-[160px]">
              <option value="">Todos os status</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Search bar */}
      <div className="panel px-4 py-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome ou CPF..."
            className="w-full bg-transparent pl-10 pr-4 py-2 text-sm text-white placeholder-[#475569] border-none outline-none" />
        </div>
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#1E2330]">
                {["CANDIDATO", "CPF", "DISPOSITIVO", "VALOR", "STATUS", "INSCRIÇÃO EM", "AÇÕES"].map(h => (
                  <th key={h} className="px-4 py-3 text-[10px] font-mono tracking-widest text-[#64748B]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">Carregando...</td></tr>
              ) : candidates.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">Nenhuma inscrição encontrada</td></tr>
              ) : candidates.map(c => (
                <tr key={c.id} className="border-b border-[#1E2330]/50 hover:bg-[#0E1220] transition-colors">
                  <td className="px-4 py-3">
                    <p className="text-sm font-semibold text-white">{c.name || "—"}</p>
                    {c.cargo && <p className="text-[10px] text-[#64748B]">{c.cargo}</p>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1]">{c.cpf || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full ${c.device === "mobile" ? "bg-blue-500/10 text-blue-400" : "bg-slate-500/10 text-slate-400"}`}>
                      {c.device === "mobile" ? <Smartphone className="h-3 w-3" /> : <Monitor className="h-3 w-3" />}
                      {c.device === "mobile" ? "Mobile" : "Desktop"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-sm text-white">{fmtBRL(c.value)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block text-[10px] px-2.5 py-1 rounded-full border font-semibold ${STATUS_COLORS[c.status] || "bg-gray-100 text-gray-800"}`}>
                      {c.status_label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#94A3B8]">{fmtDate(c.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setSelected(c)}
                        className="px-2.5 py-1 text-[11px] rounded-lg border border-[#334155] text-[#CBD5E1] hover:bg-[#1D212E]">
                        Exibir
                      </button>
                      <button onClick={() => handleDelete(c.id)}
                        className="p-1.5 text-red-400/60 hover:text-red-400 rounded-lg hover:bg-red-500/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Candidate detail modal */}
      {selected && <CandidateModal candidate={selected} onClose={() => setSelected(null)} slug={slug} />}
    </div>
  );
}

/* ─── Candidate Detail Modal ─── */
function CandidateModal({ candidate: c, onClose, slug }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#0F1219] border border-[#1E2330] rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl m-4"
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E2330]">
          <h3 className="text-base font-bold text-white">Detalhes do candidato</h3>
          <button onClick={onClose} className="text-[#64748B] hover:text-white p-1"><X className="h-5 w-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* Section: DADOS DA INSCRIÇÃO */}
          <div>
            <h4 className="text-[11px] font-mono tracking-widest text-[#8B5CF6] mb-3 flex items-center gap-2">
              <ClipboardList className="h-4 w-4" /> DADOS DA INSCRIÇÃO
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Protocolo" value={c.protocolo || "—"} />
              <Field label="Status" value={<span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-semibold ${STATUS_COLORS[c.status]}`}>{c.status_label}</span>} />
              <Field label="Valor da taxa" value={fmtBRL(c.value)} />
              <Field label="Dispositivo" value={
                <span className={`inline-flex items-center gap-1 text-[11px]`}>
                  {c.device === "mobile" ? <Smartphone className="h-3 w-3" /> : <Monitor className="h-3 w-3" />}
                  {c.device === "mobile" ? "Mobile" : "Desktop"}
                </span>
              } />
              <Field label="Data da inscrição" value={fmtDate(c.created_at)} />
              <Field label="IP" value={c.ip || "—"} />
            </div>
          </div>

          {/* Section: IDENTIFICAÇÃO */}
          <div>
            <h4 className="text-[11px] font-mono tracking-widest text-[#8B5CF6] mb-3 flex items-center gap-2">
              <Users className="h-4 w-4" /> IDENTIFICAÇÃO
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nome completo" value={c.name || "—"} />
              <Field label="CPF" value={c.cpf || "—"} />
              <Field label="E-mail" value={c.email || "—"} />
              <Field label="UF de prova" value={c.uf_prova || "—"} />
              <Field label="UF" value={c.uf || "—"} />
            </div>
          </div>

          {/* Section: CONCURSO / CARGO */}
          {(c.concurso_nome || c.cargo) && (
            <div>
              <h4 className="text-[11px] font-mono tracking-widest text-[#22C55E] mb-3 flex items-center gap-2">
                <Send className="h-4 w-4" /> CONCURSO / CARGO
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {c.concurso_nome && <Field label="Concurso" value={c.concurso_nome} />}
                {c.cargo && <Field label="Cargo" value={c.cargo} />}
              </div>
            </div>
          )}

          {/* Section: PAGAMENTO PIX */}
          <div>
            <h4 className="text-[11px] font-mono tracking-widest text-[#F59E0B] mb-3 flex items-center gap-2">
              <QrCode className="h-4 w-4" /> PAGAMENTO PIX
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status atual" value={
                <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-semibold ${STATUS_COLORS[c.status]}`}>{c.status_label}</span>
              } />
              <Field label="PIX gerado" value={
                ["pix_gerado", "pix_copiado", "pix_baixado"].includes(c.status)
                  ? <span className="text-green-400 font-semibold">Sim</span>
                  : <span className="text-[#64748B]">Não</span>
              } />
              <Field label="PIX copiado" value={
                ["pix_copiado", "pix_baixado"].includes(c.status)
                  ? <span className="text-green-400 font-semibold">Sim</span>
                  : <span className="text-[#64748B]">Não</span>
              } />
              <Field label="PIX baixado" value={
                c.status === "pix_baixado"
                  ? <span className="text-green-400 font-semibold">Sim</span>
                  : <span className="text-[#64748B]">Não</span>
              } />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <p className="text-[10px] text-[#64748B] mb-0.5">{label}</p>
      <div className="text-sm text-white">{value}</div>
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 3 — DOCUMENTOS
   ═══════════════════════════════════════ */
function DocumentosTab({ slug, color }) {
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState(new Set());

  useEffect(() => {
    const load = async () => {
      try {
        const params = search ? `?q=${encodeURIComponent(search)}` : "";
        const r = await api.get(`/projects/${slug}/concurso/documents${params}`);
        setDocs(r.data);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, [slug, search]);

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };
  const selectAll = () => {
    if (selectedIds.size === docs.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(docs.map(d => d.id)));
  };

  return (
    <div className="space-y-3">
      <div className="panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-white">Documentos</h2>
            <p className="text-[11px] text-[#64748B]">Documentos (frente e verso) enviados pelos candidatos durante a inscrição.</p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-[#64748B]">{docs.length} documento(s)</span>
            <button onClick={selectAll}
              className="px-3 py-1.5 rounded-lg border border-[#334155] text-[#CBD5E1] text-xs hover:bg-[#1D212E]">
              {selectedIds.size === docs.length && docs.length > 0 ? "Desmarcar todos" : "Selecionar todos"}
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nome ou CPF..."
            className="w-full bg-[#0D1117] border border-[#1E2330] rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-[#475569]" />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#1E2330]">
                <th className="px-3 py-3 w-10">
                  <input type="checkbox" checked={selectedIds.size === docs.length && docs.length > 0} onChange={selectAll}
                    className="rounded border-[#334155]" />
                </th>
                {["CANDIDATO", "TIPO", "FRENTE", "VERSO"].map(h => (
                  <th key={h} className="px-4 py-3 text-[10px] font-mono tracking-widest text-[#64748B]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">Carregando...</td></tr>
              ) : docs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">Nenhum documento encontrado</td></tr>
              ) : docs.map(d => (
                <tr key={d.id} className="border-b border-[#1E2330]/50 hover:bg-[#0E1220]">
                  <td className="px-3 py-3">
                    <input type="checkbox" checked={selectedIds.has(d.id)} onChange={() => toggleSelect(d.id)}
                      className="rounded border-[#334155]" />
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-semibold text-white">{d.name || "—"}</p>
                    <p className="text-[10px] text-[#64748B] font-mono">{d.cpf || "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    {d.doc_type ? (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold
                        ${d.doc_type.toUpperCase() === "RG" ? "bg-blue-500/10 text-blue-400 border border-blue-500/30" : "bg-purple-500/10 text-purple-400 border border-purple-500/30"}`}>
                        {d.doc_type.toUpperCase()}
                      </span>
                    ) : <span className="text-[#64748B] text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    {d.doc_frente_url ? (
                      <a href={d.doc_frente_url} target="_blank" rel="noreferrer"
                        className="inline-block w-16 h-20 bg-[#1E2330] rounded-lg overflow-hidden border border-[#334155] hover:border-[#8B5CF6] transition-colors">
                        <img src={d.doc_frente_url} alt="Frente" className="w-full h-full object-cover"
                          onError={e => { e.target.style.display = "none"; e.target.parentElement.innerHTML = '<span class="flex items-center justify-center h-full text-[9px] text-[#64748B]">PDF</span>'; }} />
                      </a>
                    ) : <div className="w-16 h-20 bg-[#1E2330] rounded-lg border border-[#334155] flex items-center justify-center text-[9px] text-[#475569]">—</div>}
                  </td>
                  <td className="px-4 py-3">
                    {d.doc_verso_url ? (
                      <a href={d.doc_verso_url} target="_blank" rel="noreferrer"
                        className="inline-block w-16 h-20 bg-[#1E2330] rounded-lg overflow-hidden border border-[#334155] hover:border-[#8B5CF6] transition-colors">
                        <img src={d.doc_verso_url} alt="Verso" className="w-full h-full object-cover"
                          onError={e => { e.target.style.display = "none"; e.target.parentElement.innerHTML = '<span class="flex items-center justify-center h-full text-[9px] text-[#64748B]">PDF</span>'; }} />
                      </a>
                    ) : <div className="w-16 h-20 bg-[#1E2330] rounded-lg border border-[#334155] flex items-center justify-center text-[9px] text-[#475569]">—</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 4 — ANALYTICS
   ═══════════════════════════════════════ */
function AnalyticsTab({ slug, color }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    const load = async () => {
      try { const r = await api.get(`/projects/${slug}/concurso/analytics`); setData(r.data); } catch (e) { console.error(e); }
    };
    load();
  }, [slug]);

  if (!data) return <div className="panel p-6 text-center text-[#64748B]">Carregando...</div>;

  return (
    <div className="space-y-3">
      {/* Device breakdown */}
      <div className="panel p-4">
        <h3 className="text-xs font-mono tracking-widest text-[#94A3B8] mb-4 flex items-center gap-2">
          <Monitor className="h-4 w-4" style={{ color }} /> FUNIL POR DISPOSITIVO
        </h3>
        <div className="space-y-2">
          {data.device_breakdown.map((s, i) => {
            const total = s.desktop + s.mobile || 1;
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="w-40 text-[11px] text-[#CBD5E1] truncate">{s.label}</span>
                <div className="flex-1 flex h-5 rounded-full overflow-hidden bg-[#1E2330]">
                  <div className="bg-blue-500 flex items-center justify-center text-[9px] text-white font-mono" style={{ width: `${(s.desktop / total) * 100}%` }}>
                    {s.desktop > 0 && s.desktop}
                  </div>
                  <div className="bg-green-500 flex items-center justify-center text-[9px] text-white font-mono" style={{ width: `${(s.mobile / total) * 100}%` }}>
                    {s.mobile > 0 && s.mobile}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex gap-4 mt-3 text-[10px]">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> Desktop</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" /> Mobile</span>
        </div>
      </div>

      {/* Top locations */}
      <div className="panel p-4">
        <h3 className="text-xs font-mono tracking-widest text-[#94A3B8] mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4" style={{ color }} /> TOP LOCALIZAÇÕES
        </h3>
        {data.top_locations.length === 0 ? <p className="text-[#64748B] text-sm">Sem dados</p> : (
          <div className="space-y-1.5">
            {data.top_locations.map((l, i) => {
              const max = data.top_locations[0].count || 1;
              return (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-5 text-[10px] text-[#475569] font-mono text-right">{i + 1}</span>
                  <span className="w-36 text-[11px] text-[#CBD5E1] truncate">{l.city}{l.region ? `, ${l.region}` : ""}</span>
                  <div className="flex-1 h-4 bg-[#1E2330] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(l.count / max) * 100}%`, background: color }} />
                  </div>
                  <span className="text-[11px] font-mono text-white w-8 text-right">{l.count}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   TAB 5 — CONFIGURAÇÕES
   ═══════════════════════════════════════ */
function ConfigTab({ slug, color }) {
  const [settings, setSettings] = useState({
    pix_key: "", pix_beneficiario: "", pix_cidade: "",
    telegram_bot_token: "", telegram_chat_id: "", telegram_enabled: false,
  });
  const [loading, setLoading] = useState(true);
  const [savingPix, setSavingPix] = useState(false);
  const [savingTg, setSavingTg] = useState(false);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await api.get(`/projects/${slug}/concurso/settings`);
        setSettings(s => ({ ...s, ...r.data }));
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, [slug]);

  const savePix = async () => {
    setSavingPix(true); setMsg(null);
    try {
      await api.put(`/projects/${slug}/concurso/settings`, settings);
      setMsg({ type: "ok", text: "Chave PIX salva com sucesso!" });
    } catch { setMsg({ type: "err", text: "Erro ao salvar" }); }
    setSavingPix(false);
  };

  const saveTelegram = async () => {
    setSavingTg(true); setMsg(null);
    try {
      await api.put(`/projects/${slug}/concurso/settings`, settings);
      setMsg({ type: "ok", text: "Telegram salvo com sucesso!" });
    } catch { setMsg({ type: "err", text: "Erro ao salvar" }); }
    setSavingTg(false);
  };

  const testTelegram = async () => {
    setTesting(true); setMsg(null);
    try {
      await api.post(`/projects/${slug}/concurso/settings/test-telegram`);
      setMsg({ type: "ok", text: "Mensagem de teste enviada!" });
    } catch (e) {
      setMsg({ type: "err", text: e.response?.data?.detail || "Erro ao testar" });
    }
    setTesting(false);
  };

  if (loading) return <div className="panel p-6 text-center text-[#64748B]">Carregando...</div>;

  const upd = (k, v) => setSettings(s => ({ ...s, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="panel p-4">
        <h2 className="text-lg font-bold text-white mb-1">Configurações</h2>
        <p className="text-[11px] text-[#64748B]">Configure a chave PIX e as notificações do Telegram.</p>
      </div>

      {msg && (
        <div className={`panel p-3 flex items-center gap-2 text-sm ${msg.type === "ok" ? "text-green-400 border-green-500/30" : "text-red-400 border-red-500/30"}`}>
          {msg.type === "ok" ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {msg.text}
        </div>
      )}

      {/* PIX Section */}
      <div className="panel p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: `${color}20` }}>
            <Zap className="h-5 w-5" style={{ color }} />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Chave PIX</h3>
            <p className="text-[11px] text-[#64748B]">Cadastre a chave PIX que vai receber os pagamentos das inscrições. Aceita CPF, CNPJ, e-mail, telefone ou chave aleatória.</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[10px] font-mono tracking-widest text-[#94A3B8] mb-1 block">CHAVE PIX *</label>
            <input value={settings.pix_key} onChange={e => upd("pix_key", e.target.value)}
              className="w-full bg-[#0D1117] border border-[#1E2330] rounded-lg px-3 py-2 text-sm text-white" placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-mono tracking-widest text-[#94A3B8] mb-1 block">NOME DO BENEFICIÁRIO</label>
              <input value={settings.pix_beneficiario} onChange={e => upd("pix_beneficiario", e.target.value)}
                className="w-full bg-[#0D1117] border border-[#1E2330] rounded-lg px-3 py-2 text-sm text-white" placeholder="Nome do beneficiário" />
            </div>
            <div>
              <label className="text-[10px] font-mono tracking-widest text-[#94A3B8] mb-1 block">CIDADE</label>
              <input value={settings.pix_cidade} onChange={e => upd("pix_cidade", e.target.value)}
                className="w-full bg-[#0D1117] border border-[#1E2330] rounded-lg px-3 py-2 text-sm text-white" placeholder="Cidade" />
            </div>
          </div>
          <div className="flex justify-end">
            <button onClick={savePix} disabled={savingPix}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ background: color }}>
              <Save className="h-4 w-4" /> {savingPix ? "Salvando..." : "Salvar chave PIX"}
            </button>
          </div>
        </div>
      </div>

      {/* Telegram Section */}
      <div className="panel p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
            <MessageCircle className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Notificações Telegram</h3>
            <p className="text-[11px] text-[#64748B]">Receba uma mensagem no seu bot/grupo do Telegram sempre que uma nova inscrição for criada.</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[10px] font-mono tracking-widest text-[#94A3B8] mb-1 block">BOT TOKEN *</label>
            <input type="password" value={settings.telegram_bot_token} onChange={e => upd("telegram_bot_token", e.target.value)}
              className="w-full bg-[#0D1117] border border-[#1E2330] rounded-lg px-3 py-2 text-sm text-white" placeholder="Cole o bot token aqui" />
          </div>
          <div>
            <label className="text-[10px] font-mono tracking-widest text-[#94A3B8] mb-1 block">CHAT ID (GRUPO OU USUÁRIO) *</label>
            <input value={settings.telegram_chat_id} onChange={e => upd("telegram_chat_id", e.target.value)}
              className="w-full bg-[#0D1117] border border-[#1E2330] rounded-lg px-3 py-2 text-sm text-white" placeholder="-100xxxxxxxxxx" />
          </div>

          <div className="flex items-center gap-3">
            <label className="text-[10px] font-mono tracking-widest text-[#94A3B8]">STATUS DAS NOTIFICAÇÕES</label>
            <button onClick={() => upd("telegram_enabled", !settings.telegram_enabled)}
              className={`relative w-11 h-6 rounded-full transition-colors ${settings.telegram_enabled ? "bg-green-500" : "bg-[#334155]"}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${settings.telegram_enabled ? "translate-x-5" : ""}`} />
            </button>
            <span className={`text-[10px] font-mono tracking-widest font-bold ${settings.telegram_enabled ? "text-green-400" : "text-[#64748B]"}`}>
              {settings.telegram_enabled ? "ATIVO — VOCÊ RECEBERÁ NOTIFICAÇÃO A CADA NOVA INSCRIÇÃO" : "DESATIVADO"}
            </span>
          </div>

          {/* Help box */}
          <div className="bg-[#0D1117] border border-[#1E2330] rounded-lg p-3 mt-2">
            <p className="text-[11px] text-[#F59E0B] font-semibold flex items-center gap-1 mb-2">
              <Info className="h-3.5 w-3.5" /> Como obter Bot Token e Chat ID?
            </p>
            <ol className="text-[11px] text-[#94A3B8] space-y-1 list-decimal ml-4">
              <li>Crie um bot conversando com <code className="bg-[#1E2330] px-1 rounded text-white">@BotFather</code> no Telegram (comando <code className="bg-[#1E2330] px-1 rounded text-white">/newbot</code>) — ele te dará o <strong className="text-white">Bot Token</strong>.</li>
              <li>Adicione o bot ao seu <strong className="text-white">grupo</strong> e envie qualquer mensagem.</li>
              <li>Acesse <code className="bg-[#1E2330] px-1 rounded text-blue-400">https://api.telegram.org/bot&lt;SEU_TOKEN&gt;/getUpdates</code> no navegador.</li>
              <li>Copie o valor de <code className="bg-[#1E2330] px-1 rounded text-white">chat.id</code> (grupos começam com sinal de menos, ex: <code className="bg-[#1E2330] px-1 rounded text-white">-100...</code>).</li>
              <li>Cole os valores acima e clique em <strong className="text-white">Salvar</strong>.</li>
            </ol>
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={testTelegram} disabled={testing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm border border-[#334155] text-[#CBD5E1] hover:bg-[#1D212E]">
              <Send className="h-4 w-4" /> {testing ? "Enviando..." : "Testar envio"}
            </button>
            <button onClick={saveTelegram} disabled={savingTg}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ background: color }}>
              <Save className="h-4 w-4" /> {savingTg ? "Salvando..." : "Salvar Telegram"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
