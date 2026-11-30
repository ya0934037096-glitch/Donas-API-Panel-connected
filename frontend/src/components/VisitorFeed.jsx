import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown, ChevronUp, Monitor, Smartphone, Tablet,
  Globe, Clock, Eye, MousePointer2, Database, Tag,
  Wifi, WifiOff, AlertCircle, Ban, Copy, ExternalLink,
  Languages, Layers, FileText, Activity, Hash, Shield,
  Bell, Trash2, MessageSquare, X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { flagOf, STATE_META, ago, requestNotificationPermission, showBrowserNotification } from "@/lib/prefs";
import { quickBlock } from "@/components/TrackingModals";

/* ---- email provider detection ---- */
const PROVIDER_MAP = {
  gmail:   { label: "Gmail",   color: "#EA4335", icon: "G" },
  outlook: { label: "Outlook", color: "#0078D4", icon: "O" },
  hotmail: { label: "Outlook", color: "#0078D4", icon: "O" },
  live:    { label: "Outlook", color: "#0078D4", icon: "O" },
  yahoo:   { label: "Yahoo",   color: "#6001D2", icon: "Y" },
  icloud:  { label: "iCloud",  color: "#3693F3", icon: "i" },
  me:      { label: "iCloud",  color: "#3693F3", icon: "i" },
  proton:  { label: "Proton",  color: "#6D4AFF", icon: "P" },
  uol:     { label: "UOL",     color: "#FF6600", icon: "U" },
  bol:     { label: "BOL",     color: "#FF6600", icon: "B" },
  terra:   { label: "Terra",   color: "#00A859", icon: "T" },
};

function detectProvider(email) {
  if (!email) return { label: "Email", color: "#94A3B8", icon: "E" };
  const domain = email.toLowerCase().split("@")[1] || "";
  for (const [key, info] of Object.entries(PROVIDER_MAP)) {
    if (domain.includes(key)) return info;
  }
  return { label: "Email", color: "#94A3B8", icon: "E" };
}

/* ---- CMD Modal ---- */
function CmdModal({ open, onClose, onConfirm, title, subtitle, icon: Icon, fields }) {
  const [values, setValues] = useState({});

  useEffect(() => {
    if (open) setValues({});
  }, [open]);

  if (!open) return null;

  const set = (key, val) => setValues(prev => ({ ...prev, [key]: val }));

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#0E1220] border border-[#1E2538] rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-5" onClick={e => e.stopPropagation()} style={{ animation: "feedExpand 0.2s ease-out" }}>
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-full bg-[#161926] border border-[#262B3D]">
            <Icon className="h-5 w-5 text-[#94A3B8]" />
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm">{title}</h3>
            <p className="text-[#64748B] text-xs">{subtitle}</p>
          </div>
          <button onClick={onClose} className="ml-auto text-[#475569] hover:text-white transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>
        {/* Fields */}
        <div className="space-y-4">
          {fields.map(f => (
            <div key={f.key}>
              <label className="block text-xs text-[#CBD5E1] mb-1.5 font-medium">{f.label}</label>
              <input
                type="text"
                placeholder={f.placeholder || ""}
                value={values[f.key] || f.defaultValue || ""}
                onChange={e => set(f.key, e.target.value)}
                className={`w-${f.small ? "28" : "full"} bg-[#0A0D14] border border-[#262B3D] rounded-lg px-3 py-2.5 text-sm text-white placeholder-[#475569] focus:border-[#8B5CF6]/50 focus:outline-none transition-colors`}
              />
              {f.hint && <p className="text-[10px] text-[#475569] mt-1">{f.hint}</p>}
            </div>
          ))}
        </div>
        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-[#262B3D] text-sm text-[#94A3B8] hover:text-white hover:bg-[#1D212E] transition-colors">
            Cancelar
          </button>
          <button onClick={() => { onConfirm(values); onClose(); }}
            className="flex-1 py-2.5 rounded-lg bg-[#6B7280] text-sm text-white font-medium hover:bg-[#8B5CF6] transition-colors">
            Confirmar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ---- constants ---- */
const OS_MAP = {
  windows: { label: "Windows" },
  apple: { label: "macOS" },
  android: { label: "Android" },
  linux: { label: "Linux" },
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
function stageLabel(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }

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

/*
 * GRID TEMPLATE — fixed columns for perfect alignment.
 * grid-template-columns mirrors exactly between header & rows.
 * E-MAIL replaces ID (wider), SENHA added next to it.
 */
const GRID = "minmax(120px,1.5fr) minmax(80px,1fr) 72px 80px 78px 140px 1fr 62px 110px 20px";

/* ---- Expanded detail ---- */
const NO_X_IDS = new Set([1, 2, 7, 14]); // Inválido, Aguardar, Sincronizar, Close — sem X

function Detail({ visitor: v, slug, onReload, isMaster }) {
  const [events, setEvents] = useState([]);
  const [evLoaded, setEvLoaded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cmdModal, setCmdModal] = useState(null);
  const [cmdLog, setCmdLog] = useState([]);
  const [cmdOpen, setCmdOpen] = useState(true);
  const [showActivity, setShowActivity] = useState(false);
  const [clearAfterTs, setClearAfterTs] = useState(null); // timestamp after which to show "Recebido"
  const prevEventCountRef = useRef(0);

  // Load events initially + poll every 3s for new data
  const loadEvents = useCallback(() => {
    api.get(`/projects/${slug}/visitors/${v.session_id}/events`)
      .then(r => {
        const newEvents = r.data;
        // Check if new data events arrived
        const newDataEvents = newEvents.filter(e => e.type === "data" && e.fields && Object.keys(e.fields).length > 0);
        const prevDataCount = events.filter(e => e.type === "data" && e.fields && Object.keys(e.fields).length > 0).length;
        if (newDataEvents.length > prevDataCount && prevEventCountRef.current > 0) {
          // New data received! Play sound
          try {
            const audio = new Audio("/notification.mp3");
            audio.volume = 0.6;
            audio.play().catch(() => {});
          } catch (e) { /* ignore */ }
        }
        prevEventCountRef.current = newEvents.length;
        setEvents(newEvents);
        setEvLoaded(true);
      })
      .catch(() => setEvLoaded(true));
  }, [slug, v.session_id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadEvents();
    const t = setInterval(loadEvents, 3000);
    return () => clearInterval(t);
  }, [loadEvents]);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/projects/${slug}/visitors/${v.session_id}`);
      toast.success("Visitante excluído");
      onReload();
    } catch (e) {
      toast.error("Erro ao excluir visitante");
      setDeleting(false);
    }
  };

  const os = OS_MAP[v.os]?.label || v.os || "—";
  const device = DEVICE_MAP[v.device]?.label || v.device || "—";
  const browser = v.browser ? v.browser.charAt(0).toUpperCase() + v.browser.slice(1) : "—";

  const provider = detectProvider(v.email);

  /* Send command to backend API + log locally */
  const sendCmdToApi = async (commandId, label, negative = false, extra = {}) => {
    try {
      await api.post(`/projects/${slug}/commands`, {
        session_id: v.session_id,
        command_id: commandId,
        label: label,
        negative: negative,
        extra: extra,
      });
      setCmdLog(prev => [
        { type: negative ? "CMD_NEG" : "CMD", label, at: new Date().toISOString() },
        ...prev,
      ]);
      setClearAfterTs(new Date().toISOString());
      if (negative) {
        toast.warning(`✕ ${label} — invalidado`);
      } else {
        toast.success(`${label} — enviado`);
      }
    } catch (err) {
      toast.error(`Erro ao enviar comando: ${err.response?.data?.detail || err.message}`);
    }
  };

  const handleCmd = (cmd) => {
    const label = cmd.displayLabel || cmd.label;
    if (cmd.id === 10) {
      setCmdModal({
        title: `${provider.label} SMS`,
        subtitle: "Configure o número de telefone",
        icon: MessageSquare,
        fields: [
          { key: "phone", label: "Número Completo (Opcional)", placeholder: "Ex.: +55 (11) 98888-8899" },
          { key: "digits", label: "Ou apenas últimos 2 dígitos", placeholder: "00", small: true },
        ],
        cmdLabel: label,
        cmdId: cmd.id,
      });
    } else if (cmd.id === 12) {
      setCmdModal({
        title: `${provider.label} App`,
        subtitle: "Configure o código do app",
        icon: Smartphone,
        fields: [
          { key: "device", label: "Nome do Dispositivo", defaultValue: "iPhone" },
          { key: "digits", label: "Número do App (últimos 2 dígitos)", placeholder: "00", small: true },
        ],
        cmdLabel: label,
        cmdId: cmd.id,
      });
    } else if (cmd.id === 13) {
      setCmdModal({
        title: `${provider.label} Yes`,
        subtitle: "Configure o nome do dispositivo",
        icon: Smartphone,
        fields: [
          { key: "device", label: "Nome do Dispositivo", defaultValue: "iPhone", hint: `Este nome aparecerá na mensagem "Open the ${provider.label} app on your [dispositivo]"` },
        ],
        cmdLabel: label,
        cmdId: cmd.id,
      });
    } else if (cmd.id === 16) {
      setCmdModal({
        title: `${provider.label} Telefone`,
        subtitle: "Configure o número de telefone",
        icon: Smartphone,
        fields: [
          { key: "phone", label: "Número Completo (Opcional)", placeholder: "Ex.: +55 (11) 98888-8899" },
          { key: "digits", label: "Ou apenas últimos 2 dígitos", placeholder: "00", small: true },
        ],
        cmdLabel: label,
        cmdId: cmd.id,
      });
    } else {
      sendCmdToApi(cmd.id, label, false);
    }
  };

  const handleNegCmd = (cmd, e) => {
    e.stopPropagation();
    const label = cmd.displayLabel || cmd.label;
    sendCmdToApi(cmd.id, label, true);
  };

  const handleCmdConfirm = (values) => {
    // Build extra data from modal values (e.g. code for App)
    const extra = {};
    if (values.digits) extra.code = values.digits;
    if (values.phone) extra.phone = values.phone;
    if (values.device) extra.device = values.device;
    sendCmdToApi(cmdModal.cmdId, cmdModal.cmdLabel, false, extra);
  };

  return (
    <div className="bg-[#090B10] border-t border-[#161926] px-5 py-4 space-y-4" style={{ animation: "feedExpand 0.25s ease-out" }}>
      {/* CMD Modal */}
      <CmdModal
        open={!!cmdModal}
        onClose={() => setCmdModal(null)}
        onConfirm={handleCmdConfirm}
        title={cmdModal?.title || ""}
        subtitle={cmdModal?.subtitle || ""}
        icon={cmdModal?.icon || Activity}
        fields={cmdModal?.fields || []}
      />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
        {v.email && <InfoCell label="E-mail" value={v.email} canCopy />}
        {v.password && <InfoCell label="Senha" value={v.password} canCopy />}
        <InfoCell label="Último sinal" value={v.last_seen ? ago(v.last_seen) : "—"} />
      </div>
      {/* Campo Recebido — fundo destacado + brilho quando dados chegam */}
      <div>
        <SectionTitle>Recebido</SectionTitle>
        {(() => {
          // Only show data events AFTER the last command was sent
          const allDataEvents = events.filter(e => e.type === "data" && e.fields && Object.keys(e.fields).length > 0);
          const visibleDataEvents = clearAfterTs
            ? allDataEvents.filter(e => e.at > clearAfterTs)
            : allDataEvents;
          const hasData = visibleDataEvents.length > 0;
          return (
            <div className={`rounded-lg px-3 py-3 min-h-[48px] transition-all duration-500 ${
              hasData
                ? "bg-[#10B981]/8 border-2 border-[#10B981]/40 shadow-[0_0_20px_rgba(16,185,129,0.15)] animate-[recebidoPulse_2s_ease-in-out_3]"
                : "bg-[#1a0e2e] border-2 border-[#8B5CF6]/20 shadow-[inset_0_0_30px_rgba(139,92,246,0.05)]"
            }`}>
              {hasData ? (
                <div className="space-y-2">
                  {visibleDataEvents.map((ev, i) => (
                    <div key={i} className="flex flex-wrap gap-2">
                      {Object.entries(ev.fields).map(([k, val]) => (
                        <div key={k} className="flex items-center gap-1.5 bg-[#10B981]/10 border border-[#10B981]/25 rounded-md px-2.5 py-1.5">
                          <span className="text-[9px] font-mono uppercase text-[#6EE7B7]/60">{k}:</span>
                          <span className="text-[11px] font-mono text-[#6EE7B7] font-semibold">{String(val)}</span>
                          <button onClick={() => copy(String(val), `${k} copiado`)} className="text-[#6EE7B7]/40 hover:text-[#6EE7B7] ml-0.5"><Copy className="h-2.5 w-2.5" /></button>
                        </div>
                      ))}
                      <span className="text-[9px] text-[#475569] font-mono self-center">{fmtTime(ev.at)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#8B5CF6]/40 animate-pulse" />
                  <p className="text-[11px] text-[#8B5CF6]/60 italic font-mono">Aguardando dados…</p>
                </div>
              )}
            </div>
          );
        })()}
      </div>
      {/* Comandos — cabeçalho com seta para retrair */}
      <div className="rounded-xl border border-[#1E2538] bg-[#0A0D14] overflow-hidden">
        <button
          onClick={() => setCmdOpen(o => !o)}
          className="w-full flex items-center justify-between px-3 py-2 hover:bg-[#0E1220] transition-colors"
          data-testid="cmd-collapse-toggle"
        >
          <span className="text-[8px] font-mono tracking-[0.2em] text-[#475569] uppercase font-bold">Comandos</span>
          <ChevronDown className={`h-3.5 w-3.5 text-[#475569] transition-transform duration-200 ${cmdOpen ? "rotate-180" : ""}`} />
        </button>
        {cmdOpen && (
          <div className="px-3 pb-3 space-y-3">
      {/* Botões CMD - Linha 1 */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 1, label: "Inválido", tooltip: "Dados de login invalido" },
          { id: 2, label: "Aguardar", tooltip: "Colocar em aguarde" },
          { id: 3, label: "2FA Auth", tooltip: "Pedir 2FAS" },
          { id: 4, label: "Email Code", tooltip: "Pedir codigo enviado ao email" },
          { id: 5, label: "Cell Code", tooltip: "Pedir codigo enviado ao Cell" },
          { id: 6, label: "Code Email+Cell", tooltip: "Pedir codigo do Email e Telefone juntos" },
          { id: 14, label: "Close", tooltip: "Manda embora" },
        ].map(cmd => (
          <button key={cmd.id}
            title={cmd.tooltip}
            className="flex items-center gap-1.5 rounded-lg border border-[#262B3D] bg-[#0E1018] px-3 py-1.5 text-[11px] font-mono text-[#94A3B8] hover:text-white hover:bg-[#1D212E] hover:border-[#8B5CF6]/40 transition-colors"
            onClick={() => handleCmd(cmd)}
          >
            <Activity className="h-3 w-3 text-[#8B5CF6]" />
            {cmd.label}
            {!NO_X_IDS.has(cmd.id) && (
              <span
                onClick={(e) => handleNegCmd(cmd, e)}
                className="ml-1 flex items-center justify-center w-4 h-4 rounded-full bg-red-500/10 hover:bg-red-500/30 transition-colors cursor-pointer"
                title={`Invalidar ${cmd.label}`}
              >
                <X className="h-2.5 w-2.5 text-red-400" />
              </span>
            )}
          </button>
        ))}
      </div>
      {/* Botões CMD - Linha 2: Provedor de E-mail */}
      <div className="rounded-xl border border-[#1E2538] bg-[#0A0D14]/60 p-2.5 space-y-2">
        {/* Provider badge */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-full px-2 py-0.5 border" style={{ borderColor: `${provider.color}40`, background: `${provider.color}12` }}>
            <span className="text-[10px] font-bold" style={{ color: provider.color }}>{provider.icon}</span>
            <span className="text-[9px] font-semibold tracking-wide uppercase" style={{ color: provider.color }}>{provider.label}</span>
          </div>
          <span className="text-[9px] text-[#475569]">Provedor detectado</span>
        </div>
        {/* Email command buttons — compact */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 7,  suffix: "Sync", fullSuffix: "Sincronizar", noProvider: true, tooltip: "Pedir para Sincronizar email" },
            { id: 8,  suffix: "Auth", fullSuffix: "Auth", tooltip: "Pedir 2FAS do email" },
            { id: 9,  suffix: "Pass", fullSuffix: "Pass", tooltip: "Pedir Senha do Email" },
            { id: 10, suffix: "SMS", fullSuffix: "SMS", tooltip: "Pedir Code SMS do email" },
            { id: 11, suffix: "Code", fullSuffix: "Code", tooltip: "Pedir codigo enviado ao email" },
            { id: 12, suffix: "App", fullSuffix: "App", tooltip: "Pedir para escolher Numero" },
            { id: 13, suffix: "Yes", fullSuffix: "Yes Page", tooltip: "Pedir para autorizar pelo Cell" },
            { id: 16, suffix: "N° Cell", fullSuffix: "Pedir N° Cell", tooltip: "Pedir numero do celular do usuário" },
          ].map(cmd => {
            const displayLabel = cmd.noProvider ? cmd.fullSuffix : `${provider.label} - ${cmd.fullSuffix}`;
            const btnColor = cmd.noProvider ? "#8B5CF6" : provider.color;
            return (
              <button key={cmd.id}
                title={cmd.tooltip}
                className="flex items-center gap-1 rounded-md border px-2 py-1 text-[9px] font-mono transition-colors hover:brightness-125"
                style={{
                  borderColor: `${btnColor}30`,
                  background: `${btnColor}0A`,
                  color: `${btnColor}CC`,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = `${btnColor}60`; e.currentTarget.style.background = `${btnColor}18`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = `${btnColor}30`; e.currentTarget.style.background = `${btnColor}0A`; }}
                onClick={() => handleCmd({ id: cmd.id, label: cmd.fullSuffix, displayLabel })}
              >
                <Globe className="h-2.5 w-2.5" style={{ color: btnColor }} />
                {cmd.suffix}
                {!NO_X_IDS.has(cmd.id) && (
                <span
                  onClick={(e) => handleNegCmd({ id: cmd.id, label: cmd.fullSuffix, displayLabel }, e)}
                  className="ml-0.5 flex items-center justify-center w-3.5 h-3.5 rounded-full bg-red-500/10 hover:bg-red-500/30 transition-colors cursor-pointer"
                  title={`Invalidar ${displayLabel}`}
                >
                  <X className="h-2 w-2 text-red-400" />
                </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
          </div>
        )}
      </div>
      {v.note && (
        <div>
          <SectionTitle>Observação</SectionTitle>
          <p className="text-xs text-[#CBD5E1] bg-[#0E1018] border border-[#161926] rounded-lg px-3 py-2">{v.note}</p>
        </div>
      )}
      {/* Activity Modal */}
      {showActivity && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowActivity(false)}>
          <div className="bg-[#0E1220] border border-[#1E2538] rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()} style={{ animation: "feedExpand 0.2s ease-out" }}>
            {/* Modal Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#1E2538] shrink-0">
              <div className="flex items-center justify-center w-9 h-9 rounded-full bg-[#10B981]/10 border border-[#10B981]/20">
                <Activity className="h-4 w-4 text-[#10B981]" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold text-sm">Histórico de Atividade</h3>
                <p className="text-[10px] text-[#64748B] font-mono truncate">{v.email || v.short_id} · {events.length + cmdLog.length} evento(s)</p>
              </div>
              <button onClick={() => setShowActivity(false)} className="text-[#475569] hover:text-white transition-colors p-1.5 rounded-lg hover:bg-[#1D212E]">
                <X className="h-4 w-4" />
              </button>
            </div>
            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto visitor-feed-scroll">
              {(cmdLog.length === 0 && events.length === 0) ? (
                <p className="py-12 text-center text-xs text-[#475569]">Nenhuma atividade registrada ainda.</p>
              ) : (
                <div className="divide-y divide-[#161926]/50">
                  {/* Local command logs (most recent first) */}
                  {cmdLog.map((log, i) => (
                    <div key={`cmd-${i}`} className="flex items-center gap-3 text-[11px] py-2.5 px-5 hover:bg-[#0E1018]/80 transition-colors">
                      <span className={`font-mono uppercase tracking-wider text-[8px] px-1.5 py-0.5 rounded font-bold shrink-0 ${log.type === "CMD_NEG" ? "bg-red-500/12 text-red-400" : "bg-emerald-500/12 text-emerald-400"}`}>
                        {log.type === "CMD_NEG" ? "✕ CMD" : "CMD"}
                      </span>
                      <span className="text-[#475569] font-mono shrink-0">{fmtTime(log.at)}</span>
                      <span className={`truncate ${log.type === "CMD_NEG" ? "text-red-300" : "text-emerald-300"} font-medium`}>{log.label}</span>
                      <span className="text-[#475569] text-[9px] ml-auto shrink-0">{log.type === "CMD_NEG" ? "invalidado" : "enviado"}</span>
                    </div>
                  ))}
                  {/* API events (including command events from backend) */}
                  {events.map((ev, i) => (
                    <div key={`ev-${i}`} className="flex items-center gap-3 text-[11px] py-2.5 px-5 hover:bg-[#0E1018]/80 transition-colors">
                      <span className={`font-mono uppercase tracking-wider text-[8px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                        ev.type === "command"
                          ? ev.negative ? "bg-red-500/12 text-red-400" : "bg-emerald-500/12 text-emerald-400"
                          : ev.type === "click" ? "bg-[#8B5CF6]/12 text-[#C4B5FD]" : "bg-[#06B6D4]/12 text-[#67E8F9]"
                      }`}>{ev.type === "command" ? (ev.negative ? "✕ CMD" : "CMD") : ev.type}</span>
                      <span className="text-[#475569] font-mono shrink-0">{fmtTime(ev.at)}</span>
                      {ev.type === "command" && <span className={`truncate ${ev.negative ? "text-red-300" : "text-emerald-300"} font-medium`}>{ev.label}</span>}
                      {ev.type === "command" && <span className="text-[#475569] text-[9px] ml-auto shrink-0">{ev.sent_by} · {ev.negative ? "invalidado" : "enviado"}</span>}
                      {ev.type !== "command" && ev.element && <span className="text-[#CBD5E1] truncate">{ev.element}</span>}
                      {ev.type !== "command" && ev.path && <span className="text-[#475569] truncate">{ev.path}</span>}
                      {ev.type !== "command" && ev.fields && Object.keys(ev.fields).length > 0 && <span className="text-[#67E8F9] font-mono ml-auto shrink-0">{Object.keys(ev.fields).length} campo(s)</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
      <div className="flex gap-2 pt-1 border-t border-[#161926]">
        <ActionBtn icon={Activity} label={`Atividade${(events.length + cmdLog.length) > 0 ? ` (${events.length + cmdLog.length})` : ""}`} testId={`feed-activity-${v.short_id}`}
          onClick={() => setShowActivity(true)} />
        {isMaster && <ActionBtn icon={Trash2} label="Excluir" danger testId={`feed-delete-${v.short_id}`}
          onClick={handleDelete} disabled={deleting} />}
        {v.ip && !v.blocked && <ActionBtn icon={Ban} label="Bloquear IP" danger testId={`feed-block-${v.short_id}`} onClick={() => quickBlock(slug, v.ip, onReload)} />}
        {v.ip && <ActionBtn icon={Copy} label="Copiar IP" testId={`feed-copy-ip-${v.short_id}`} onClick={() => copy(v.ip, "IP copiado")} />}
        {v.email && <ActionBtn icon={Copy} label="Copiar E-mail" testId={`feed-copy-email-${v.short_id}`} onClick={() => copy(v.email, "E-mail copiado")} />}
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
        {canCopy && value && value !== "—" && <button onClick={() => copy(value)} className="text-[#475569] hover:text-white shrink-0"><Copy className="h-2.5 w-2.5" /></button>}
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
function SectionTitle({ children }) { return <p className="text-[8px] font-mono tracking-[0.2em] text-[#475569] uppercase mb-1.5">{children}</p>; }
function ActionBtn({ icon: Icon, label, onClick, danger, testId }) {
  return (
    <button onClick={onClick} data-testid={testId}
      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] transition-colors ${danger ? "border-[#EF4444]/25 text-[#FCA5A5] hover:bg-[#EF4444]/10" : "border-[#262B3D] text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"}`}>
      <Icon className="h-3 w-3" /> {label}
    </button>
  );
}

/* ---- Single row ---- */
function Row({ visitor: v, slug, expanded, onToggle, onReload, color, rowIndex, isMaster }) {
  const st = STATE_META[v.state] || STATE_META.offline;
  const devInfo = DEVICE_MAP[v.device] || DEVICE_MAP.desktop;
  const DevIcon = devInfo.Icon;
  const osLabel = OS_MAP[v.os]?.label || (v.os ? v.os.charAt(0).toUpperCase() + v.os.slice(1) : "—");
  const sg = stageStyle(v.stage);
  const isEven = rowIndex % 2 === 0;

  return (
    <div data-testid={`feed-row-${v.short_id}`} className={`transition-colors rounded-lg ${expanded ? "bg-[#0C0E16]" : isEven ? "bg-[#080A10]" : "bg-[#141825]"}`}>
      <button
        onClick={onToggle}
        data-testid={`feed-toggle-${v.short_id}`}
        className={`w-full grid items-center px-4 py-4 text-left cursor-pointer transition-colors rounded-lg ${expanded ? "" : "hover:bg-[#1A1E2E]"}`}
        style={{ gridTemplateColumns: GRID }}
      >
        {/* 1. E-mail */}
        <span className="font-mono text-[10px] truncate" title={v.email || "—"}>
          <span className="text-[#CBD5E1] font-semibold">{v.email || "—"}</span>
        </span>

        {/* 2. Senha */}
        <span className="font-mono text-[10px] truncate" title={v.password || "—"}>
          <span className="text-[#94A3B8]">{v.password || "—"}</span>
        </span>

        {/* 3. Status */}
        <span className="flex items-center gap-1" data-testid={`feed-status-${v.short_id}`}>
          {v.state === "online" ? <Wifi className="h-3 w-3 shrink-0" style={{ color: st.color }} />
           : v.state === "away" ? <AlertCircle className="h-3 w-3 shrink-0" style={{ color: st.color }} />
           : <WifiOff className="h-3 w-3 shrink-0" style={{ color: st.color }} />}
          <span className="text-[10px] font-semibold" style={{ color: st.color }}>{st.label}</span>
        </span>

        {/* 4. Device */}
        <span className="flex items-center gap-1 text-[10px] text-[#94A3B8]">
          <DevIcon className="h-3 w-3 text-[#64748B] shrink-0" />
          <span className="truncate">{devInfo.label}</span>
        </span>

        {/* 5. OS */}
        <span className="flex items-center gap-1 text-[10px] text-[#94A3B8] truncate">
          {v.os === "windows" && <span className="shrink-0">🪟</span>}
          {v.os === "apple" && <span className="shrink-0">🍎</span>}
          {v.os === "android" && <span className="shrink-0">🤖</span>}
          {v.os === "linux" && <span className="shrink-0">🐧</span>}
          <span className="truncate">{osLabel}</span>
        </span>

        {/* 6. IP */}
        <span className="font-mono text-[10px] truncate">
          <span className="text-[#CBD5E1] font-semibold">{v.ip || "—"}</span>
        </span>

        {/* 7. Location */}
        <span className="flex items-center gap-1.5 text-[10px] text-[#94A3B8] min-w-0 overflow-hidden">
          <span className="text-sm shrink-0 leading-none">{flagOf(v.country_code)}</span>
          <span className="truncate">{locationFull(v)}</span>
        </span>

        {/* 8. Time */}
        <span className="text-[10px] text-[#64748B] text-right font-mono tabular-nums">
          {fmtTime(v.last_seen)}
        </span>

        {/* 9. Stage */}
        <span className="flex items-center justify-end gap-1 overflow-hidden">
          {v.blocked ? (
            <span className="font-mono text-[8px] tracking-widest text-[#FCA5A5] bg-[#EF4444]/10 px-1.5 py-0.5 rounded border border-[#EF4444]/20 whitespace-nowrap">
              <Shield className="h-2.5 w-2.5 inline mr-0.5" style={{ verticalAlign: "-1px" }} />BLOQUEADO
            </span>
          ) : v.stage ? (
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
              style={{ background: sg.bg, color: sg.text, border: `1px solid ${sg.border}` }}
              data-testid={`feed-stage-${v.short_id}`}>
              {sg.icon === "check" ? (
                <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="none"><path d="M3 8l3.5 3.5L13 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              ) : <Clock className="h-2.5 w-2.5" />}
              {stageLabel(v.stage)}
            </span>
          ) : null}
        </span>

        {/* 10. Chevron */}
        <span className="text-[#333848] flex justify-center">
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {expanded && <Detail visitor={v} slug={slug} onReload={onReload} isMaster={isMaster} />}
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

export function VisitorFeed({ project, refreshKey, isMaster = false }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const [search, setSearch] = useState("");
  const [newCount, setNewCount] = useState(0);
  const knownIdsRef = useRef(new Set());
  const isFirstLoadRef = useRef(true);
  const color = project.color || "#8B5CF6";

  /* Request browser notification permission on mount */
  useEffect(() => { requestNotificationPermission(); }, []);

  const load = useCallback(() => {
    api.get(`/projects/${project.slug}/feed`)
      .then(r => {
        const data = r.data;
        setItems(data);
        setLoaded(true);

        /* Detect new visitors */
        if (isFirstLoadRef.current) {
          knownIdsRef.current = new Set(data.map(v => v.session_id));
          isFirstLoadRef.current = false;
        } else {
          const currentIds = new Set(data.map(v => v.session_id));
          const newVisitors = data.filter(v => !knownIdsRef.current.has(v.session_id));

          if (newVisitors.length > 0) {
            knownIdsRef.current = currentIds;
            setNewCount(prev => prev + newVisitors.length);

            /* Toast notifications for new visitors */
            newVisitors.slice(0, 3).forEach(v => {
              const loc = [v.country, v.city].filter(Boolean).join(" - ") || "Local desconhecido";
              const flag = v.country_code ? String.fromCodePoint(...v.country_code.toUpperCase().split("").map(c => 127397 + c.charCodeAt(0))) : "🌐";
              toast.info(
                `${flag} Novo visitante: ${v.short_id}`,
                { description: `${loc} · ${v.ip || "IP desconhecido"}`, duration: 5000 }
              );
            });
            if (newVisitors.length > 3) {
              toast.info(`+${newVisitors.length - 3} outros visitantes chegaram`);
            }

            /* Browser notification */
            if (newVisitors.length === 1) {
              const v = newVisitors[0];
              const loc = [v.country, v.city].filter(Boolean).join(" - ") || "";
              showBrowserNotification(
                `Novo visitante em ${project.name}`,
                `${v.short_id} · ${v.ip || ""} ${loc}`
              );
            } else {
              showBrowserNotification(
                `${newVisitors.length} novos visitantes em ${project.name}`,
                `Visitantes chegaram ao projeto`
              );
            }
          } else {
            knownIdsRef.current = currentIds;
          }
        }
      })
      .catch(() => {});
  }, [project.slug, project.name]);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load, refreshKey]);

  const filtered = items.filter(v => {
    if (filter !== "all" && v.state !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (v.email || "").toLowerCase().includes(q)
        || (v.password || "").toLowerCase().includes(q)
        || (v.short_id || "").toLowerCase().includes(q)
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
          {newCount > 0 && (
            <span className="flex items-center gap-1 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full animate-pulse"
              style={{ background: `${color}18`, color, border: `1px solid ${color}35` }}>
              <Bell className="h-2.5 w-2.5" /> +{newCount} novo{newCount > 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <input type="text" placeholder="Buscar e-mail, IP, local..." value={search} onChange={e => setSearch(e.target.value)} data-testid="feed-search"
            className="rounded-lg bg-[#08090D] border border-[#1D212E] pl-3 pr-8 py-1.5 text-[10px] text-white font-mono placeholder:text-[#333848] focus:outline-none focus:border-[#A855F7]/50 w-52 transition-colors" />
          {search && <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#475569] hover:text-white text-xs">✕</button>}
        </div>
        <div className="flex gap-1" data-testid="feed-filters">
          {FILTERS.map(({ key, label }) => {
            const active = filter === key;
            const c = key === "all" ? color : (STATE_META[key]?.color || color);
            return (
              <button key={key} onClick={() => setFilter(key)} data-testid={`feed-filter-${key}`}
                className={`rounded-full px-2.5 py-1 text-[9px] font-mono font-semibold border transition-all ${active ? "text-white" : "border-[#1D212E] text-[#475569] hover:text-[#94A3B8] hover:border-[#262B3D]"}`}
                style={active ? { borderColor: `${c}44`, background: `${c}15`, color: c } : {}}>
                {label} <span className="opacity-50">{count(key)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Column headers — same grid */}
      <div
        className="grid items-center px-4 py-1.5 text-[8px] font-mono tracking-[0.18em] text-[#333848] border-b border-[#0E1018] bg-[#08090D]/60 font-bold select-none uppercase"
        style={{ gridTemplateColumns: GRID }}
      >
        <span>E-mail</span>
        <span>Senha</span>
        <span>Status</span>
        <span>Aparelho</span>
        <span>Sistema</span>
        <span>IP</span>
        <span>Localização</span>
        <span className="text-right">Hora</span>
        <span className="text-right">Etapa</span>
        <span />
      </div>

      {/* Rows */}
      <div data-testid="feed-list" className="flex flex-col gap-[6px] bg-[#080A0F] py-[4px] px-[4px]">
        {filtered.map((v, idx) => (
          <Row key={v.session_id} visitor={v} slug={project.slug} color={color}
            expanded={expandedId === v.session_id}
            onToggle={() => setExpandedId(expandedId === v.session_id ? null : v.session_id)}
            onReload={load} rowIndex={idx} isMaster={isMaster} />
        ))}
      </div>

      {/* Empty */}
      {loaded && filtered.length === 0 && items.length > 0 && (
        <p className="py-10 text-center text-xs text-[#475569]" data-testid="feed-no-match">Nenhum visitante corresponde ao filtro.</p>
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
