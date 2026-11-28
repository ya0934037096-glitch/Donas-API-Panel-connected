import { useCallback, useEffect, useState } from "react";
import {
  ChevronDown, ChevronUp, Monitor, Smartphone, Tablet,
  Globe, Clock, Eye, MousePointer2, Database, Tag,
  Wifi, WifiOff, AlertCircle, Ban, Copy, ExternalLink,
  Languages, Layers, FileText, Activity, Hash, Shield,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { flagOf, STATE_META, ago } from "@/lib/prefs";
import { quickBlock } from "@/components/TrackingModals";

/* ---- constants ---- */
const OS_MAP = {
  windows: { label: "Windows", short: "Win" },
  apple: { label: "macOS", short: "Mac" },
  android: { label: "Android", short: "And" },
  linux: { label: "Linux", short: "Lin" },
};

const DEVICE_MAP = {
  mobile: { label: "Mobile", Icon: Smartphone },
  desktop: { label: "Desktop", Icon: Monitor },
  tablet: { label: "Tablet", Icon: Tablet },
};

const STAGE_STYLES = {
  concluido: { bg: "#10B98118", text: "#10B981", border: "#10B98130", icon: "check" },
  aguardando: { bg: "#F59E0B18", text: "#F59E0B", border: "#F59E0B30", icon: "clock" },
};

function stageStyle(s) {
  const k = (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return STAGE_STYLES[k] || { bg: "#A855F718", text: "#A855F7", border: "#A855F730", icon: "dot" };
}

function stageLabel(s) {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fmtTime(iso) {
  if (!iso) return "—";
  try { return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }); }
  catch { return "—"; }
}

function fmtDateTime(iso) {
  if (!iso) return "—";
  try { return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }); }
  catch { return "—"; }
}

function locationFull(v) {
  const parts = [];
  if (v.country || v.country_code) parts.push(v.country || v.country_code);
  if (v.city) parts.push(v.city);
  if (v.region) parts.push(v.region);
  return parts.join(" - ") || "Local desconhecido";
}

const copy = async (txt, label = "Copiado") => {
  try { await navigator.clipboard.writeText(txt); toast.success(label); }
  catch { toast.error("Não foi possível copiar"); }
};

/* ---- Expanded detail ---- */
function Detail({ visitor: v, slug, onReload }) {
  const [events, setEvents] = useState([]);
  const [evLoaded, setEvLoaded] = useState(false);

  useEffect(() => {
    api.get(`/projects/${slug}/visitors/${v.session_id}/events`)
      .then(r => { setEvents(r.data); setEvLoaded(true); })
      .catch(() => setEvLoaded(true));
  }, [slug, v.session_id]);

  const os = OS_MAP[v.os]?.label || v.os || "—";
  const device = DEVICE_MAP[v.device]?.label || v.device || "—";
  const browser = v.browser ? v.browser.charAt(0).toUpperCase() + v.browser.slice(1) : "—";

  return (
    <div className="bg-[#090B10] border-t border-[#161926] px-5 py-4 space-y-4" style={{ animation: "feedExpand 0.25s ease-out" }}>
      {/* Grid de informações */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        <InfoCell label="Dispositivo" value={device} />
        <InfoCell label="Sistema" value={os} />
        <InfoCell label="Navegador" value={browser} />
        <InfoCell label="IP" value={v.ip || "—"} canCopy />
        <InfoCell label="Primeira visita" value={fmtDateTime(v.first_seen)} />
        <InfoCell label="Último sinal" value={v.last_seen ? ago(v.last_seen) : "—"} />
        {v.referrer && <InfoCell label="Referrer" value={v.referrer} />}
        {v.language && <InfoCell label="Idioma" value={v.language} />}
        {v.screen && <InfoCell label="Resolução" value={v.screen} />}
        {v.name && <InfoCell label="Nome" value={v.name} />}
        {v.user_agent && <InfoCell label="User Agent" value={v.user_agent} span2 />}
      </div>

      {/* Contadores */}
      <div className="flex flex-wrap gap-2">
        <StatChip icon={Eye} label="Visitas" value={v.visits || 0} />
        <StatChip icon={MousePointer2} label="Clicks" value={v.clicks || 0} color="#C4B5FD" />
        <StatChip icon={Database} label="Dados" value={v.data_count || v.data || 0} color="#67E8F9" />
        <StatChip icon={FileText} label="Páginas" value={v.pages?.length || 0} color="#FCD34D" />
      </div>

      {/* Páginas */}
      {v.pages?.length > 0 && (
        <div>
          <SectionTitle>Páginas Visitadas</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {v.pages.map((pg, i) => (
              <span key={i} className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#0E1018] border border-[#161926] text-[#94A3B8]">{pg}</span>
            ))}
          </div>
        </div>
      )}

      {/* Observação */}
      {v.note && (
        <div>
          <SectionTitle>Observação</SectionTitle>
          <p className="text-xs text-[#CBD5E1] bg-[#0E1018] border border-[#161926] rounded-lg px-3 py-2">{v.note}</p>
        </div>
      )}

      {/* Eventos recentes */}
      {evLoaded && events.length > 0 && (
        <div>
          <SectionTitle>Últimos Eventos ({events.length})</SectionTitle>
          <div className="space-y-0.5 max-h-36 overflow-y-auto rounded-lg border border-[#161926]">
            {events.slice(0, 12).map((ev, i) => (
              <div key={i} className="flex items-center gap-3 text-[11px] py-1.5 px-3 bg-[#0E1018]/60 hover:bg-[#0E1018]">
                <span className={`font-mono uppercase tracking-wider text-[8px] px-1.5 py-0.5 rounded font-bold ${
                  ev.type === "click" ? "bg-[#8B5CF6]/12 text-[#C4B5FD]" : "bg-[#06B6D4]/12 text-[#67E8F9]"
                }`}>{ev.type}</span>
                <span className="text-[#475569] font-mono">{fmtTime(ev.at)}</span>
                {ev.element && <span className="text-[#CBD5E1] truncate">{ev.element}</span>}
                {ev.path && <span className="text-[#475569] truncate">{ev.path}</span>}
                {ev.fields && Object.keys(ev.fields).length > 0 && (
                  <span className="text-[#67E8F9] font-mono">{Object.keys(ev.fields).length} campo(s)</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ações */}
      <div className="flex gap-2 pt-1 border-t border-[#161926]">
        {v.ip && !v.blocked && (
          <ActionBtn icon={Ban} label="Bloquear IP" danger testId={`feed-block-${v.short_id}`}
            onClick={() => quickBlock(slug, v.ip, onReload)} />
        )}
        {v.ip && (
          <ActionBtn icon={Copy} label="Copiar IP" testId={`feed-copy-ip-${v.short_id}`}
            onClick={() => copy(v.ip, "IP copiado")} />
        )}
        <ActionBtn icon={Hash} label="Copiar ID" testId={`feed-copy-sid-${v.short_id}`}
          onClick={() => copy(v.session_id, "Session ID copiado")} />
      </div>
    </div>
  );
}

function InfoCell({ label, value, canCopy, span2 }) {
  return (
    <div className={`bg-[#0E1018] rounded-lg p-2.5 border border-[#161926] ${span2 ? "col-span-2" : ""}`}>
      <p className="text-[8px] font-mono tracking-[0.2em] text-[#475569] uppercase mb-0.5">{label}</p>
      <div className="flex items-center gap-1.5">
        <p className="text-[11px] text-[#CBD5E1] break-all leading-snug">{value}</p>
        {canCopy && value && value !== "—" && (
          <button onClick={() => copy(value)} className="text-[#475569] hover:text-white shrink-0"><Copy className="h-2.5 w-2.5" /></button>
        )}
      </div>
    </div>
  );
}

function StatChip({ icon: Icon, label, value, color = "#94A3B8" }) {
  return (
    <div className="flex items-center gap-1.5 bg-[#0E1018] rounded-lg px-2.5 py-1.5 border border-[#161926]">
      <Icon className="h-3 w-3" style={{ color }} />
      <span className="font-mono text-xs font-bold text-white">{value}</span>
      <span className="text-[9px] text-[#64748B]">{label}</span>
    </div>
  );
}

function SectionTitle({ children }) {
  return <p className="text-[8px] font-mono tracking-[0.2em] text-[#475569] uppercase mb-1.5">{children}</p>;
}

function ActionBtn({ icon: Icon, label, onClick, danger, testId }) {
  return (
    <button onClick={onClick} data-testid={testId}
      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] transition-colors ${
        danger
          ? "border-[#EF4444]/25 text-[#FCA5A5] hover:bg-[#EF4444]/10"
          : "border-[#262B3D] text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"
      }`}>
      <Icon className="h-3 w-3" /> {label}
    </button>
  );
}

/* ---- Single row ---- */
function Row({ visitor: v, slug, expanded, onToggle, onReload, color }) {
  const st = STATE_META[v.state] || STATE_META.offline;
  const devInfo = DEVICE_MAP[v.device] || DEVICE_MAP.desktop;
  const DevIcon = devInfo.Icon;
  const osLabel = OS_MAP[v.os]?.label || (v.os ? v.os.charAt(0).toUpperCase() + v.os.slice(1) : "");
  const sg = stageStyle(v.stage);

  return (
    <div data-testid={`feed-row-${v.short_id}`} className={`transition-colors ${expanded ? "bg-[#0C0E16]" : ""}`}>
      <button
        onClick={onToggle}
        data-testid={`feed-toggle-${v.short_id}`}
        className={`w-full flex items-center gap-1.5 md:gap-2.5 px-3 md:px-4 py-2.5 text-left cursor-pointer transition-colors
          ${expanded ? "" : "hover:bg-[#0C0E16]/60"} border-b border-[#111320]`}
      >
        {/* ID */}
        <span className="font-mono text-[10px] text-[#475569] w-[68px] shrink-0 truncate">
          <span className="text-[#64748B]">ID:</span> <span className="text-[#CBD5E1] font-semibold">{v.short_id}</span>
        </span>

        {/* Status indicator dot + text */}
        <span className="flex items-center gap-1 w-[66px] shrink-0" data-testid={`feed-status-${v.short_id}`}>
          {v.state === "online" ? (
            <Wifi className="h-3 w-3 shrink-0" style={{ color: st.color }} />
          ) : v.state === "away" ? (
            <AlertCircle className="h-3 w-3 shrink-0" style={{ color: st.color }} />
          ) : (
            <WifiOff className="h-3 w-3 shrink-0" style={{ color: st.color }} />
          )}
          <span className="text-[10px] font-semibold" style={{ color: st.color }}>{st.label}</span>
        </span>

        {/* Device */}
        <span className="hidden sm:flex items-center gap-1 w-[64px] shrink-0 text-[10px] text-[#94A3B8]">
          <DevIcon className="h-3 w-3 text-[#64748B]" />
          <span>{devInfo.label}</span>
        </span>

        {/* OS */}
        {osLabel && (
          <span className="hidden md:flex items-center gap-1 w-[72px] shrink-0 text-[10px] text-[#94A3B8]">
            {v.os === "windows" && <span className="text-[10px]">🪟</span>}
            {v.os === "apple" && <span className="text-[10px]">🍎</span>}
            {v.os === "android" && <span className="text-[10px]">🤖</span>}
            {v.os === "linux" && <span className="text-[10px]">🐧</span>}
            <span>{osLabel}</span>
          </span>
        )}

        {/* IP */}
        <span className="hidden lg:block font-mono text-[10px] w-[115px] shrink-0 truncate">
          <span className="text-[#475569]">IP: </span>
          <span className="text-[#CBD5E1] font-semibold">{v.ip || "—"}</span>
        </span>

        {/* Flag + Location */}
        <span className="flex items-center gap-1.5 flex-1 min-w-0 text-[10px] text-[#94A3B8]">
          <span className="text-sm shrink-0 leading-none">{flagOf(v.country_code)}</span>
          <span className="truncate">{locationFull(v)}</span>
        </span>

        {/* Time */}
        <span className="hidden sm:block text-[10px] text-[#64748B] w-[55px] shrink-0 text-right font-mono tabular-nums">
          {fmtTime(v.last_seen)}
        </span>

        {/* Tags */}
        {v.tags?.length > 0 && (
          <span className="hidden xl:flex items-center gap-1 shrink-0">
            {v.tags.map(t => (
              <span key={t} className="font-mono text-[8px] tracking-wider font-bold px-1.5 py-0.5 rounded"
                style={{ background: `${color}15`, color: color || "#C4B5FD", border: `1px solid ${color}30` }}>
                <Tag className="h-2 w-2 inline mr-0.5" style={{ verticalAlign: "-1px" }} />{t}
              </span>
            ))}
          </span>
        )}

        {/* Stage badge */}
        {v.stage && (
          <span className="hidden sm:inline-flex items-center gap-1 text-[9px] font-semibold px-2 py-0.5 rounded-full shrink-0"
            style={{ background: sg.bg, color: sg.text, border: `1px solid ${sg.border}` }}
            data-testid={`feed-stage-${v.short_id}`}>
            {sg.icon === "check" ? (
              <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="none"><path d="M3 8l3.5 3.5L13 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            ) : (
              <Clock className="h-2.5 w-2.5" />
            )}
            {stageLabel(v.stage)}
          </span>
        )}

        {/* Blocked */}
        {v.blocked && (
          <span className="font-mono text-[8px] tracking-widest text-[#FCA5A5] bg-[#EF4444]/10 px-1.5 py-0.5 rounded border border-[#EF4444]/20 shrink-0">
            <Shield className="h-2.5 w-2.5 inline mr-0.5" style={{ verticalAlign: "-1px" }} />BLOQUEADO
          </span>
        )}

        {/* Chevron */}
        <span className="shrink-0 text-[#333848] ml-0.5">
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {expanded && <Detail visitor={v} slug={slug} onReload={onReload} />}
    </div>
  );
}

/* ---- Main feed ---- */
const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "online", label: "Online" },
  { key: "away", label: "Ausente" },
  { key: "offline", label: "Offline" },
];

export function VisitorFeed({ project, refreshKey }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState("");
  const color = project.color || "#8B5CF6";

  const load = useCallback(() => {
    api.get(`/projects/${project.slug}/feed`)
      .then(r => { setItems(r.data); setLoaded(true); })
      .catch(() => {});
  }, [project.slug]);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load, refreshKey]);

  const filtered = items.filter(v => {
    if (filter !== "all" && v.state !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (v.short_id || "").toLowerCase().includes(q)
        || (v.ip || "").includes(q)
        || (v.country || "").toLowerCase().includes(q)
        || (v.city || "").toLowerCase().includes(q)
        || (v.region || "").toLowerCase().includes(q)
        || (v.name || "").toLowerCase().includes(q)
        || (v.stage || "").toLowerCase().includes(q)
        || (v.tags || []).some(t => t.toLowerCase().includes(q));
    }
    return true;
  });

  const count = (k) => k === "all" ? items.length : items.filter(v => v.state === k).length;

  return (
    <div className="panel overflow-hidden" data-testid="visitor-feed">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#161926] flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 mr-auto">
          <Activity className="h-4 w-4" style={{ color }} />
          <span className="font-mono text-[10px] tracking-[0.16em] text-[#94A3B8] uppercase font-semibold">Feed de Visitantes</span>
          <span className="flex items-center gap-1 text-[9px] text-[#10B981]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" /> Live
          </span>
          <span className="font-mono text-[10px] text-[#475569]">({count("all")} total)</span>
        </div>

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar IP, ID, local, tag..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            data-testid="feed-search"
            className="rounded-lg bg-[#08090D] border border-[#1D212E] pl-3 pr-8 py-1.5 text-[10px] text-white font-mono placeholder:text-[#333848] focus:outline-none focus:border-[#A855F7]/50 w-52 transition-colors"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#475569] hover:text-white text-xs">✕</button>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-1" data-testid="feed-filters">
          {FILTERS.map(({ key, label }) => {
            const active = filter === key;
            const c = key === "all" ? color : (STATE_META[key]?.color || color);
            return (
              <button
                key={key}
                onClick={() => setFilter(key)}
                data-testid={`feed-filter-${key}`}
                className={`rounded-full px-2.5 py-1 text-[9px] font-mono font-semibold border transition-all ${
                  active ? "text-white" : "border-[#1D212E] text-[#475569] hover:text-[#94A3B8] hover:border-[#262B3D]"
                }`}
                style={active ? { borderColor: `${c}44`, background: `${c}15`, color: c } : {}}
              >
                {label} <span className="opacity-50">{count(key)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Column headers */}
      <div className="flex items-center gap-1.5 md:gap-2.5 px-3 md:px-4 py-1.5 text-[8px] font-mono tracking-[0.18em] text-[#333848] border-b border-[#0E1018] bg-[#08090D]/60 font-bold select-none uppercase">
        <span className="w-[68px] shrink-0">ID</span>
        <span className="w-[66px] shrink-0">Status</span>
        <span className="hidden sm:block w-[64px] shrink-0">Aparelho</span>
        <span className="hidden md:block w-[72px] shrink-0">Sistema</span>
        <span className="hidden lg:block w-[115px] shrink-0">IP</span>
        <span className="flex-1">Localização</span>
        <span className="hidden sm:block w-[55px] shrink-0 text-right">Hora</span>
        <span className="hidden xl:block w-[40px] shrink-0">Tags</span>
        <span className="hidden sm:block w-[80px] shrink-0">Etapa</span>
        <span className="w-[16px] shrink-0" />
      </div>

      {/* Rows */}
      <div data-testid="feed-list" className="max-h-[calc(100vh-370px)] overflow-y-auto visitor-feed-scroll">
        {filtered.map(v => (
          <Row
            key={v.session_id}
            visitor={v}
            slug={project.slug}
            color={color}
            expanded={expandedId === v.session_id}
            onToggle={() => setExpandedId(expandedId === v.session_id ? null : v.session_id)}
            onReload={load}
          />
        ))}
      </div>

      {/* Empty states */}
      {loaded && filtered.length === 0 && items.length > 0 && (
        <p className="py-10 text-center text-xs text-[#475569]" data-testid="feed-no-match">
          Nenhum visitante corresponde ao filtro.
        </p>
      )}
      {loaded && items.length === 0 && (
        <div className="py-12 text-center" data-testid="feed-empty">
          <WifiOff className="h-8 w-8 mx-auto text-[#262B3D] mb-3" />
          <p className="text-sm text-[#475569]">Nenhum visitante registrado ainda.</p>
          <p className="text-xs text-[#333848] mt-1">Conecte o script de tracking ao seu site para começar a receber dados em tempo real.</p>
        </div>
      )}
    </div>
  );
}
