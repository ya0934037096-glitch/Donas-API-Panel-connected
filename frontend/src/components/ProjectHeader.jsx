import { useCallback, useEffect, useRef, useState } from "react";
import {
  Sun, Moon, Volume2, VolumeX, ShieldCheck, Globe, Ban, LogOut,
  Wifi, MousePointer2, Database, Trash2, Users, Download,
  Monitor, Smartphone, Apple, Chrome, Compass, Flame, ChevronDown,
  DollarSign, QrCode, Copy, Eye, TrendingUp, FileText,
} from "lucide-react";
import { api, IMAGES } from "@/lib/api";
import { getTheme, setTheme, getSound, setSound as saveSound, playNotificationSound, flagOf, placeOf, STATE_META } from "@/lib/prefs";

const OS_ICON = { windows: Monitor, apple: Apple, android: Smartphone, linux: Monitor };
const BROWSER_ICON = { chrome: Chrome, safari: Compass, firefox: Flame, edge: Globe };
export const DeviceIcons = ({ a, className = "h-3 w-3 text-[#64748B]" }) => {
  const Os = OS_ICON[a.os] || (a.device === "mobile" ? Smartphone : Monitor);
  const Br = BROWSER_ICON[a.browser] || Compass;
  return <><Os className={className} /><Br className={className} /></>;
};

const NavItem = ({ icon: Icon, label, onClick, danger, testId, badge }) => (
  <button
    onClick={onClick}
    data-testid={testId}
    className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
      danger ? "text-[#FCA5A5] hover:bg-[#EF4444]/10" : "text-[#CBD5E1] hover:text-white hover:bg-[#1D212E]"
    }`}
  >
    <Icon className="h-4 w-4" /> {label}
    {badge > 0 && <span className="ml-0.5 rounded-full bg-[#EF4444] px-1.5 text-[10px] font-mono text-white">{badge}</span>}
  </button>
);

const StatCard = ({ children, testId }) => (
  <div data-testid={testId} className="panel p-3 flex flex-col">{children}</div>
);

const EMPTY = { online: 0, away: 0, offline: 0, clicks: 0, data: 0, wallets: 0, blocked_ips: 0, access: [] };

export function ProjectHeader({ project, isMaster, refreshKey, onAdmin, onDomains, onBlock, onExit, onWallets, onClicks, onData, onVisitors, onClear }) {
  const p = project;
  const color = p.color || "#8B5CF6";
  const isConcurso = p.template === "concurso";
  const [m, setM] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(new Date());
  const [sound, setSoundState] = useState(getSound);
  const [dark, setDark] = useState(getTheme() !== "light");
  const [headerOpen, setHeaderOpen] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [concursoDash, setConcursoDash] = useState(null);
  const [concursoActivity, setConcursoActivity] = useState([]);
  const prev = useRef(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const downloadTxt = useCallback(async () => {
    setDownloading(true);
    try {
      const { data: visitors } = await api.get(`/projects/${p.slug}/feed`);
      if (!visitors || visitors.length === 0) {
        alert("Nenhum visitante para exportar.");
        setDownloading(false);
        return;
      }
      const ts = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
      let txt = `════════════════════════════════════════════════════════\n`;
      txt += `  DONAS API PANEL — EXPORTAÇÃO DE VISITANTES\n`;
      txt += `════════════════════════════════════════════════════════\n`;
      txt += `  Projeto:    ${p.name}\n`;
      txt += `  Exportado:  ${ts} (BRT)\n`;
      txt += `  Total:      ${visitors.length} visitante(s)\n`;
      txt += `════════════════════════════════════════════════════════\n\n`;

      visitors.forEach((v, i) => {
        const loc = [v.city, v.region, v.country].filter(Boolean).join(", ");
        const firstSeen = v.first_seen ? new Date(v.first_seen).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—";
        const lastSeen = v.last_seen ? new Date(v.last_seen).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—";
        txt += `┌─── Visitante ${i + 1} ───────────────────────────────────\n`;
        txt += `│  E-mail:       ${v.email || "—"}\n`;
        txt += `│  Senha:        ${v.password || "—"}\n`;
        txt += `│  Status:       ${(v.state || "—").toUpperCase()}\n`;
        txt += `│  Etapa:        ${v.stage || "—"}\n`;
        txt += `│\n`;
        txt += `│  IP:           ${v.ip || "—"}\n`;
        txt += `│  Localização:  ${loc || "—"}\n`;
        txt += `│  Aparelho:     ${v.device || "—"}\n`;
        txt += `│  Sistema:      ${v.os || "—"}\n`;
        txt += `│  Navegador:    ${v.browser || "—"}\n`;
        txt += `│  Tela:         ${v.screen || "—"}\n`;
        txt += `│  Idioma:       ${v.language || "—"}\n`;
        txt += `│\n`;
        txt += `│  Primeiro acesso: ${firstSeen}\n`;
        txt += `│  Último sinal:    ${lastSeen}\n`;
        txt += `│  Visitas:         ${v.visits || 0}\n`;
        txt += `│  Clicks:          ${v.clicks || 0}\n`;
        txt += `│  Dados enviados:  ${v.data_count || 0}\n`;
        if (v.tags && v.tags.length > 0) {
          txt += `│  Tags:            ${v.tags.join(", ")}\n`;
        }
        if (v.note) {
          txt += `│  Nota:            ${v.note}\n`;
        }
        if (v.referrer) {
          txt += `│  Referrer:        ${v.referrer}\n`;
        }
        txt += `│  Session ID:      ${v.session_id}\n`;
        txt += `└────────────────────────────────────────────────────\n\n`;
      });

      txt += `════════════════════════════════════════════════════════\n`;
      txt += `  FIM DO RELATÓRIO — ${visitors.length} visitante(s)\n`;
      txt += `════════════════════════════════════════════════════════\n`;

      const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${p.slug}-visitantes-${new Date().toISOString().slice(0,10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Erro ao exportar:", err);
      alert("Erro ao exportar visitantes.");
    }
    setDownloading(false);
  }, [p.slug, p.name]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  /* ── Concurso dashboard loading ── */
  const loadConcurso = useCallback(async () => {
    if (!isConcurso) return;
    try {
      const [dashRes, actRes] = await Promise.all([
        api.get(`/projects/${p.slug}/concurso/dashboard`),
        api.get(`/projects/${p.slug}/concurso/activity?limit=6`),
      ]);
      const oldDash = concursoDash;
      if (oldDash && soundRef.current) {
        if (dashRes.data.inscricoes > oldDash.inscricoes || dashRes.data.pix_baixado_count > oldDash.pix_baixado_count) {
          playNotificationSound();
        }
      }
      setConcursoDash(dashRes.data);
      setConcursoActivity(actRes.data);
      setLoaded(true);
    } catch (err) { console.error("Concurso dashboard error:", err); }
  }, [p.slug, isConcurso]);

  const load = useCallback(async () => {
    if (isConcurso) return;
    try {
      const { data } = await api.get(`/projects/${p.slug}/live`);
      const old = prev.current;
      if (old && soundRef.current) {
        // Som apenas para novos dados/visitantes, NÃO para mudança de online/clicks
        if (data.data > old.data || data.total_visitors > old.total_visitors) {
          playNotificationSound();
        }
      }
      prev.current = data;
      setM(data); setLoaded(true);
    } catch { /* keep last values */ }
  }, [p.slug, isConcurso]);

  useEffect(() => {
    prev.current = null;
    if (isConcurso) {
      loadConcurso();
      const t = setInterval(loadConcurso, 10000);
      return () => clearInterval(t);
    } else {
      load();
      const t = setInterval(load, 3000);
      return () => clearInterval(t);
    }
  }, [load, loadConcurso, refreshKey, isConcurso]);

  const toggleTheme = () => { const next = dark ? "light" : "dark"; setTheme(next); setDark(!dark); };
  const toggleSound = () => { const next = !sound; setSoundState(next); saveSound(next); if (next) playNotificationSound(); };

  const time = now.toLocaleTimeString("pt-BR", { hour12: false });
  const date = now.toLocaleDateString("pt-BR");
  const wallets = m.wallets ?? p.wallets_count ?? 0;

  const fmtBRL = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const fmtTime2 = (d) => d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "";

  const CONCURSO_ACTIVITY_ICONS = { acesso: Eye, inscricao: Users, pix_gerado: QrCode, pix_copiado: Copy, pix_baixado: Download };
  const CONCURSO_ACTIVITY_COLORS = { acesso: "text-slate-400", inscricao: "text-blue-400", pix_gerado: "text-purple-400", pix_copiado: "text-amber-400", pix_baixado: "text-green-400" };

  return (
    <div className="space-y-2.5" data-testid="project-header" style={{ "--pc": color }}>
      {/* top bar */}
      <div className="panel px-3 py-2 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2.5 mr-auto">
          <img src={IMAGES.logo} alt="" className="h-7 w-auto object-contain" />
          <div className="hidden md:block">
            <p className="font-display text-xs font-bold text-white leading-none">{p.name}</p>
            <p className="font-mono text-[8px] tracking-[0.2em] text-[#64748B] mt-0.5">
              {isConcurso ? "PAINEL DO CONCURSO" : "PAINEL DO PROJETO"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#262B3D] bg-[#08090D]/60 px-2.5 py-1" data-testid="header-clock">
          <span className="font-mono text-xs text-white tabular-nums">{time}</span>
          <span className="h-3 w-px bg-[#262B3D]" />
          <span className="font-mono text-[11px] text-[#94A3B8]">{date}</span>
          <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: "#10B981" }} />
        </div>

        <button onClick={toggleTheme} data-testid="header-theme" title={dark ? "Mudar para tema claro" : "Mudar para tema escuro"}
          className="p-1.5 rounded-lg text-[#CBD5E1] hover:text-white hover:bg-[#1D212E]">
          {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
        <button onClick={toggleSound} data-testid="header-sound" title={isConcurso ? "Tocar som quando chegar inscrição ou pagamento" : "Tocar som quando chegar visitante, clique ou dado"}
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs ${sound ? "text-[#10B981]" : "text-[#FCA5A5]"} hover:bg-[#1D212E]`}>
          {sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />} Som {sound ? "ON" : "OFF"}
        </button>

        <span className="h-4 w-px bg-[#262B3D] hidden lg:block" />
        {!isConcurso && <NavItem icon={Download} label={downloading ? "Baixando..." : "Exportar"} onClick={downloadTxt} testId="header-download" />}
        {isMaster && <NavItem icon={ShieldCheck} label="Administração" onClick={onAdmin} testId="header-admin" />}
        {isMaster && <NavItem icon={Globe} label="Domínios" onClick={onDomains} testId="header-domains" />}
        {isMaster && !isConcurso && <NavItem icon={Ban} label="BLOCK/IPS" onClick={onBlock} testId="header-block" badge={m.blocked_ips} />}
        <NavItem icon={LogOut} label="Sair" onClick={onExit} danger testId="header-exit" />
      </div>

      {/* cards — Concurso vs Operador */}
      <div className="panel overflow-hidden">
        <button
          onClick={() => setHeaderOpen(o => !o)}
          className="w-full flex items-center justify-between px-3 py-2 hover:bg-[#0E1220] transition-colors"
          data-testid="header-collapse-toggle"
        >
          <span className="text-[8px] font-mono tracking-[0.2em] text-[#475569] uppercase font-bold">
            {isConcurso ? "Resumo do Concurso" : "Resumo do Projeto"}
          </span>
          <ChevronDown className={`h-3.5 w-3.5 text-[#475569] transition-transform duration-200 ${headerOpen ? "rotate-180" : ""}`} />
        </button>
        {headerOpen && isConcurso && concursoDash && (
          <div className="p-2.5 space-y-2.5">
            {/* KPI row */}
            <div className="grid grid-cols-2 xl:grid-cols-5 gap-2.5">
              <StatCard testId="card-concurso-acessos">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
                  <Eye className="h-3.5 w-3.5" style={{ color: "#3B82F6" }} /> ACESSOS
                </div>
                <p className="font-display text-2xl font-bold text-white mt-1">{concursoDash.acessos}</p>
              </StatCard>
              <StatCard testId="card-concurso-inscricoes">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
                  <Users className="h-3.5 w-3.5" style={{ color: "#6366F1" }} /> INSCRIÇÕES
                </div>
                <p className="font-display text-2xl font-bold text-white mt-1">{concursoDash.inscricoes}</p>
                <p className="text-[10px] text-[#64748B]">{concursoDash.conversions.insc_pix}% geram PIX</p>
              </StatCard>
              <StatCard testId="card-concurso-valor">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
                  <DollarSign className="h-3.5 w-3.5" style={{ color: "#8B5CF6" }} /> VALOR TOTAL
                </div>
                <p className="font-display text-xl font-bold text-white mt-1">{fmtBRL(concursoDash.valor_total)}</p>
                <p className="text-[10px] text-[#64748B]">{concursoDash.pix_gerado_count} PIX gerados</p>
              </StatCard>
              <StatCard testId="card-concurso-copiados">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
                  <Copy className="h-3.5 w-3.5" style={{ color: "#A855F7" }} /> PIX COPIADOS
                </div>
                <p className="font-display text-xl font-bold text-white mt-1">{fmtBRL(concursoDash.valor_copiado)}</p>
                <p className="text-[10px] text-[#64748B]">{concursoDash.pix_copiado_count} cópias</p>
              </StatCard>
              <StatCard testId="card-concurso-baixados">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
                  <Download className="h-3.5 w-3.5" style={{ color: "#22C55E" }} /> PIX BAIXADOS
                </div>
                <p className="font-display text-xl font-bold text-white mt-1">{fmtBRL(concursoDash.valor_baixado)}</p>
                <p className="text-[10px] text-[#64748B]">{concursoDash.pix_baixado_count} downloads</p>
              </StatCard>
            </div>

            {/* Funnel mini + Últimas atividades */}
            <div className="grid xl:grid-cols-2 gap-2.5">
              {/* Mini funnel */}
              <StatCard testId="card-concurso-funnel">
                <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8] mb-2">
                  <TrendingUp className="h-3.5 w-3.5" style={{ color }} /> FUNIL DE CONVERSÃO
                </div>
                <div className="space-y-1.5">
                  {concursoDash.funnel.map((f, i) => {
                    const max = Math.max(...concursoDash.funnel.map(x => x.count), 1);
                    const colors = ["#3B82F6", "#6366F1", "#8B5CF6", "#A855F7", "#22C55E"];
                    return (
                      <div key={i} className="space-y-0.5">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-[#CBD5E1]">{f.label}</span>
                          <span className="font-mono text-white">{f.count} {f.pct != null && <span className="text-[#64748B]">({f.pct}%)</span>}</span>
                        </div>
                        <div className="h-2 bg-[#1E2330] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(3, (f.count / max) * 100)}%`, background: colors[i] || colors[0] }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center gap-3 text-[10px]">
                  <span className="text-[#64748B]">Conversão geral:</span>
                  <span className="font-mono font-bold text-white">{concursoDash.conversions.geral}%</span>
                </div>
              </StatCard>

              {/* Últimas atividades */}
              <StatCard testId="card-concurso-activity">
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
                    <FileText className="h-3.5 w-3.5" style={{ color }} /> ÚLTIMAS ATIVIDADES
                  </span>
                  <span className="flex items-center gap-1 text-[9px] text-[#10B981]"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" /> Live</span>
                </div>
                {concursoActivity.length === 0 ? (
                  <p className="flex-1 flex items-center justify-center text-[11px] text-[#64748B] py-3">Nenhuma atividade ainda</p>
                ) : (
                  <ul className="space-y-1">
                    {concursoActivity.map((a, i) => {
                      const Ic = CONCURSO_ACTIVITY_ICONS[a.type] || Eye;
                      const cl = CONCURSO_ACTIVITY_COLORS[a.type] || "text-slate-400";
                      return (
                        <li key={i} className="flex items-center gap-2 text-[11px] py-1 border-b border-[#1E2330]/30 last:border-0">
                          <Ic className={`h-3 w-3 shrink-0 ${cl}`} />
                          <span className={`flex-1 truncate ${cl}`}>{a.label}</span>
                          <span className="text-[#334155] font-mono text-[9px] shrink-0">{fmtTime2(a.at)}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </StatCard>
            </div>
          </div>
        )}
        {headerOpen && !isConcurso && (
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 p-2.5">
        {/* visitantes */}
        <StatCard testId="card-visitors">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
              <Wifi className="h-3.5 w-3.5" style={{ color }} /> VISITANTES
            </span>
            <span className="flex items-center gap-1 text-[9px] text-[#10B981]"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" /> Live</span>
          </div>
          <ul className="mt-2 space-y-1">
            {["online", "away", "offline"].map((k) => {
              const { label, color: c } = STATE_META[k];
              return (
                <li key={k}>
                  <button onClick={() => onVisitors(k)} data-testid={`visitors-${k}`}
                    className="w-full flex items-center justify-between rounded-md px-2.5 py-1 transition-opacity hover:opacity-80" style={{ background: `${c}14` }}>
                    <span className="font-mono text-base font-bold" style={{ color: c }} data-testid={`visitors-${k}-count`}>{m[k]}</span>
                    <span className="text-[11px] text-[#94A3B8]">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </StatCard>

        {/* clicks */}
        <StatCard testId="card-clicks">
          <div className="flex items-center justify-between">
            <MousePointer2 className="h-4 w-4" style={{ color }} />
            {isMaster && (
              <button onClick={() => onClear("clicks")} data-testid="clear-clicks-btn" title="Limpar clicks" className="text-[#475569] hover:text-[#EF4444]">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-1.5">
            <p className="font-display text-3xl font-bold text-white leading-none" data-testid="clicks-count">{m.clicks}</p>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#64748B] mt-1">CLICKS</p>
          </div>
          <button onClick={onClicks} data-testid="card-clicks-btn"
            className="flex items-center justify-center gap-1.5 rounded-md border border-[#262B3D] bg-[#08090D]/60 py-1.5 text-[11px] text-[#CBD5E1] hover:border-[#475569]">
            <Globe className="h-3 w-3" /> Ver detalhes
          </button>
        </StatCard>

        {/* dados + wallets */}
        <StatCard testId="card-data">
          <div className="flex items-center justify-between">
            <Database className="h-4 w-4" style={{ color }} />
            {isMaster && (
              <button onClick={() => onClear("data")} data-testid="clear-data-btn" title="Limpar dados" className="text-[#475569] hover:text-[#EF4444]">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex-1 grid grid-cols-2 py-1.5 divide-x divide-[#1D212E]">
            <button onClick={onData} data-testid="card-data-btn" title="Ver dados recebidos" className="flex flex-col items-center justify-center hover:opacity-80">
              <p className="font-display text-2xl font-bold text-white leading-none" data-testid="data-count">{m.data}</p>
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#64748B] mt-1">DADOS</p>
            </button>
            <button onClick={onWallets} className="flex flex-col items-center justify-center hover:opacity-80">
              <p className="font-display text-2xl font-bold text-white leading-none" data-testid="card-wallets-count">{wallets}</p>
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#64748B] mt-1">WALLETS</p>
            </button>
          </div>
          <button onClick={onWallets} data-testid="card-wallets-btn"
            className="flex items-center justify-center gap-1.5 rounded-md border border-[#262B3D] bg-[#08090D]/60 py-1.5 text-[11px] text-[#CBD5E1] hover:border-[#475569]">
            <Database className="h-3 w-3" /> Ver carteiras
          </button>
        </StatCard>

        {/* últimos acessos */}
        <StatCard testId="card-access">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
              <Users className="h-3.5 w-3.5" style={{ color }} /> ÚLTIMOS ACESSOS
            </span>
            <span className="flex items-center gap-1 text-[9px] text-[#10B981]"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" /> Live</span>
          </div>
          <ul className="mt-2 space-y-1.5" data-testid="access-list">
            {m.access.map((a) => (
              <li key={a.session_id}>
                <button onClick={() => onVisitors("all")} className="w-full flex items-center gap-1.5 text-[11px] text-left hover:opacity-80" title={`IP ${a.ip}`}>
                  <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: STATE_META[a.state]?.color }} />
                  <span>{flagOf(a.country_code)}</span>
                  <span className="text-[#CBD5E1] truncate flex-1">{placeOf(a)}</span>
                  <DeviceIcons a={a} />
                </button>
              </li>
            ))}
          </ul>
          {loaded && m.access.length === 0 && (
            <p className="flex-1 flex items-center justify-center text-[11px] text-[#64748B] py-3" data-testid="access-empty">Nenhum acesso ainda</p>
          )}
        </StatCard>
      </div>
        )}
      </div>
    </div>
  );
}
