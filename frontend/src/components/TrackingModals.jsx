import { useCallback, useEffect, useState } from "react";
import { Ban, Copy, Plus, Code2, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, errMsg } from "@/lib/api";
import { ago, flagOf, placeOf, STATE_META } from "@/lib/prefs";
import { DeviceIcons } from "@/components/ProjectHeader";

const usePoll = (url, open) => {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const load = useCallback(() => api.get(url).then((r) => { setItems(r.data); setLoaded(true); }).catch(() => {}), [url]);
  useEffect(() => {
    if (!open) { setLoaded(false); return undefined; }
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [open, load]);
  return { items, loaded, reload: load };
};

const Shell = ({ open, onOpenChange, title, subtitle, testId, children, wide = true }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent data-testid={testId}
      className={`${wide ? "max-w-5xl" : "max-w-2xl"} bg-[#0B0D14] border-[#262B3D] text-white max-h-[88vh] overflow-y-auto`}>
      <DialogHeader>
        <DialogTitle className="font-display">{title}</DialogTitle>
        {subtitle && <DialogDescription className="text-[#94A3B8]">{subtitle}</DialogDescription>}
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);

const Empty = ({ children, testId }) => (
  <p data-testid={testId} className="py-12 text-center text-sm text-[#64748B]">{children}</p>
);

const copyText = async (txt, label = "Copiado") => {
  try { await navigator.clipboard.writeText(txt); toast.success(label); } catch { toast.error("Não foi possível copiar"); }
};

export const quickBlock = async (slug, ip, onDone) => {
  if (!ip) return;
  try {
    const { data } = await api.post(`/projects/${slug}/blocked-ips`, { ip, reason: "Bloqueado pelo painel" });
    toast.success(`IP ${data.ip} bloqueado${data.kicked_sessions ? ` · ${data.kicked_sessions} sessão(ões) expulsa(s)` : ""}`);
    onDone?.();
  } catch (e) { toast.error(errMsg(e)); }
};

const BlockBtn = ({ slug, ip, blocked, onDone }) => (
  blocked
    ? <span className="font-mono text-[10px] tracking-widest text-[#FCA5A5]">BLOQUEADO</span>
    : <button onClick={() => quickBlock(slug, ip, onDone)} data-testid={`block-ip-${ip}`} title="Bloquear este IP"
        className="flex items-center gap-1 rounded-md border border-[#EF4444]/30 px-2 py-1 text-[11px] text-[#FCA5A5] hover:bg-[#EF4444]/10">
        <Ban className="h-3 w-3" /> Bloquear
      </button>
);

/* ---------------- integration help ---------------- */
const Integration = ({ slug }) => {
  const base = `${process.env.REACT_APP_BACKEND_URL}/api/track/${slug}`;
  const tag = `<script src="${base}/script.js" async></script>`;
  return (
    <details className="panel p-4 mt-4" data-testid="integration-help">
      <summary className="cursor-pointer text-sm text-[#CBD5E1] flex items-center gap-2"><Code2 className="h-4 w-4 text-[#A855F7]" /> Como alimentar este painel (API)</summary>
      <div className="mt-3 space-y-3 text-xs text-[#94A3B8]">
        <p>Opção 1 — cole no site do projeto (antes de <code>&lt;/body&gt;</code>). Ele conta visitantes, online/ausente (5s sem atividade), clicks, formulários e expulsa IP bloqueado:</p>
        <div className="flex items-start gap-2">
          <code className="flex-1 break-all rounded-md bg-[#08090D] border border-[#262B3D] p-2 text-[#C4B5FD]">{tag}</code>
          <button onClick={() => copyText(tag, "Script copiado")} data-testid="copy-script-btn" className="p-2 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"><Copy className="h-4 w-4" /></button>
        </div>
        <p>Opção 2 — seu sistema envia direto (JSON, sem login):</p>
        <ul className="font-mono text-[11px] space-y-1 text-[#CBD5E1]">
          <li>POST {base}/session  {"{ session_id, event: visit|heartbeat|online|away|leave, country_code?, country?, city? }"}</li>
          <li>POST {base}/click  {"{ session_id, element?, path? }"}</li>
          <li>POST {base}/data  {"{ session_id, fields: { ... } }"}</li>
          <li>GET  {base}/status?session_id=…  → 403 {"{ blocked: true, action: \"kick\" }"} se bloqueado</li>
        </ul>
        <p>Envie <code>heartbeat</code> a cada ~3s. Sem sinal por 15s o visitante vira Offline.</p>
      </div>
    </details>
  );
};

/* ---------------- visitors ---------------- */
const FILTERS = [["all", "Todos"], ["online", "Online"], ["away", "Ausente"], ["offline", "Offline"]];

export const VisitorsModal = ({ open, onOpenChange, project, initialFilter = "all", onChange }) => {
  const [filter, setFilter] = useState(initialFilter);
  useEffect(() => { if (open) setFilter(initialFilter); }, [open, initialFilter]);
  const { items, loaded, reload } = usePoll(`/projects/${project.slug}/visitors`, open);
  const shown = filter === "all" ? items : items.filter((v) => v.state === filter);
  const count = (k) => (k === "all" ? items.length : items.filter((v) => v.state === k).length);

  return (
    <Shell open={open} onOpenChange={onOpenChange} testId="visitors-modal" title={`Visitantes · ${project.name}`}
      subtitle="Atualiza sozinho a cada 3 segundos. Ausente = 5s sem atividade; volta a Online quando o visitante mexe na página.">
      <div className="flex flex-wrap gap-2" data-testid="visitors-filter">
        {FILTERS.map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)} data-testid={`visitors-filter-${k}`}
            className={`rounded-full px-3 py-1 text-xs border ${filter === k ? "border-[#A855F7] text-white bg-[#9333EA]/15" : "border-[#262B3D] text-[#94A3B8] hover:text-white"}`}>
            {label} <span className="font-mono ml-1 opacity-70">{count(k)}</span>
          </button>
        ))}
      </div>
      <div className="panel overflow-x-auto mt-3">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="text-left font-mono text-[10px] tracking-widest text-[#64748B] border-b border-[#1D212E]">
              <th className="px-4 py-3">STATUS</th><th className="px-4 py-3">LOCAL</th><th className="px-4 py-3">IP</th>
              <th className="px-4 py-3">APARELHO</th><th className="px-4 py-3">PÁGINA</th><th className="px-4 py-3">ÚLTIMO SINAL</th><th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D212E]" data-testid="visitors-list">
            {shown.map((v) => (
              <tr key={v.session_id} data-testid={`visitor-row-${v.session_id}`}>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: STATE_META[v.state].color }}>
                    <span className="h-2 w-2 rounded-full" style={{ background: STATE_META[v.state].color }} /> {STATE_META[v.state].label}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#CBD5E1]">{flagOf(v.country_code)} {placeOf({ ...v, ip: "" })}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1]">{v.ip || "—"}</td>
                <td className="px-4 py-3"><span className="flex items-center gap-1.5"><DeviceIcons a={v} className="h-3.5 w-3.5 text-[#94A3B8]" /><span className="text-xs text-[#64748B]">{v.device || ""}</span></span></td>
                <td className="px-4 py-3 text-xs text-[#94A3B8] truncate max-w-[160px]">{v.path || "/"}</td>
                <td className="px-4 py-3 text-xs text-[#94A3B8]">{ago(v.last_seen)}</td>
                <td className="px-4 py-3 text-right"><BlockBtn slug={project.slug} ip={v.ip} blocked={v.blocked} onDone={() => { reload(); onChange?.(); }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {loaded && shown.length === 0 && <Empty testId="visitors-empty">Nenhum visitante {filter === "all" ? "ainda" : `${STATE_META[filter].label.toLowerCase()} agora`}.</Empty>}
      </div>
      <Integration slug={project.slug} />
    </Shell>
  );
};

/* ---------------- clicks ---------------- */
export const ClicksModal = ({ open, onOpenChange, project, onChange }) => {
  const { items, loaded, reload } = usePoll(`/projects/${project.slug}/clicks`, open);
  return (
    <Shell open={open} onOpenChange={onOpenChange} testId="clicks-modal" title={`Clicks · ${project.name}`}
      subtitle={`${items.length} click(s) registrado(s). Atualiza sozinho a cada 3 segundos.`}>
      <div className="panel overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="text-left font-mono text-[10px] tracking-widest text-[#64748B] border-b border-[#1D212E]">
              <th className="px-4 py-3">QUANDO</th><th className="px-4 py-3">ONDE CLICOU</th><th className="px-4 py-3">PÁGINA</th>
              <th className="px-4 py-3">LOCAL</th><th className="px-4 py-3">IP</th><th className="px-4 py-3">APARELHO</th><th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D212E]" data-testid="clicks-list">
            {items.map((c) => (
              <tr key={c.id} data-testid={`click-row-${c.id}`}>
                <td className="px-4 py-3 text-xs text-[#94A3B8] whitespace-nowrap">{ago(c.at)}</td>
                <td className="px-4 py-3 text-white truncate max-w-[200px]">{c.element || "—"}</td>
                <td className="px-4 py-3 text-xs text-[#94A3B8] truncate max-w-[160px]">{c.path || "/"}</td>
                <td className="px-4 py-3 text-[#CBD5E1] whitespace-nowrap">{flagOf(c.country_code)} {placeOf({ ...c, ip: "" })}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1]">{c.ip || "—"}</td>
                <td className="px-4 py-3"><span className="flex items-center gap-1.5"><DeviceIcons a={c} className="h-3.5 w-3.5 text-[#94A3B8]" /></span></td>
                <td className="px-4 py-3 text-right"><BlockBtn slug={project.slug} ip={c.ip} onDone={() => { reload(); onChange?.(); }} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {loaded && items.length === 0 && <Empty testId="clicks-empty">Nenhum click registrado ainda.</Empty>}
      </div>
      <Integration slug={project.slug} />
    </Shell>
  );
};

/* ---------------- data ---------------- */
export const DataModal = ({ open, onOpenChange, project }) => {
  const { items, loaded } = usePoll(`/projects/${project.slug}/data`, open);
  return (
    <Shell open={open} onOpenChange={onOpenChange} testId="data-modal" title={`Dados recebidos · ${project.name}`}
      subtitle={`${items.length} envio(s). Atualiza sozinho a cada 3 segundos.`}>
      <ul className="space-y-2" data-testid="data-list">
        {items.map((d) => (
          <li key={d.id} className="panel p-4" data-testid={`data-row-${d.id}`}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
              <span>{ago(d.at)}</span><span>{flagOf(d.country_code)} {placeOf({ ...d, ip: "" })}</span>
              <span className="font-mono">{d.ip}</span><span className="flex items-center gap-1"><DeviceIcons a={d} /></span>
              {d.path && <span className="truncate">{d.path}</span>}
            </div>
            <dl className="mt-2 grid sm:grid-cols-2 gap-x-6 gap-y-1">
              {Object.entries(d.fields || {}).map(([k, v]) => (
                <div key={k} className="flex gap-2 text-sm min-w-0">
                  <dt className="font-mono text-[11px] text-[#64748B] shrink-0 pt-0.5">{k}</dt>
                  <dd className="text-white break-all flex-1">{v}</dd>
                  <button onClick={() => copyText(v)} className="text-[#475569] hover:text-white"><Copy className="h-3 w-3" /></button>
                </div>
              ))}
              {Object.keys(d.fields || {}).length === 0 && <span className="text-xs text-[#64748B]">sem campos</span>}
            </dl>
          </li>
        ))}
      </ul>
      {loaded && items.length === 0 && <Empty testId="data-empty">Nenhum dado recebido ainda.</Empty>}
    </Shell>
  );
};

/* ---------------- block IPs ---------------- */
export const BlockModal = ({ open, onOpenChange, project, onChange }) => {
  const { items, loaded, reload } = usePoll(`/projects/${project.slug}/blocked-ips`, open);
  const [ip, setIp] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async (e) => {
    e.preventDefault();
    if (!ip.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/projects/${project.slug}/blocked-ips`, { ip: ip.trim(), reason });
      toast.success(`IP ${data.ip} bloqueado${data.kicked_sessions ? ` · ${data.kicked_sessions} sessão(ões) expulsa(s)` : ""}`);
      setIp(""); setReason(""); reload(); onChange?.();
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  };
  const remove = async (b) => {
    try { await api.delete(`/projects/${project.slug}/blocked-ips/${b.id}`); toast.success(`IP ${b.ip} desbloqueado`); reload(); onChange?.(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <Shell open={open} onOpenChange={onOpenChange} wide={false} testId="block-modal" title={`BLOCK/IPS · ${project.name}`}
      subtitle="O IP bloqueado deixa de contar, é recusado pela API e expulso da página na hora.">
      <form onSubmit={add} className="panel p-4 grid sm:grid-cols-[1fr_1fr_auto] gap-2" data-testid="block-form">
        <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="IP ex.: 189.20.10.5 ou 189.20.10.0/24" data-testid="block-ip-input"
          className="rounded-lg bg-[#08090D] border border-[#262B3D] px-3 py-2 text-sm text-white font-mono placeholder:text-[#475569] focus:outline-none focus:border-[#A855F7]" />
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo (opcional)" maxLength={200} data-testid="block-reason-input"
          className="rounded-lg bg-[#08090D] border border-[#262B3D] px-3 py-2 text-sm text-white placeholder:text-[#475569] focus:outline-none focus:border-[#A855F7]" />
        <button disabled={busy || !ip.trim()} data-testid="block-submit-btn"
          className="flex items-center justify-center gap-1.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-50 px-4 py-2 text-sm text-white font-medium">
          <Plus className="h-4 w-4" /> Bloquear
        </button>
      </form>
      <ul className="panel divide-y divide-[#1D212E] mt-3" data-testid="blocked-list">
        {items.map((b) => (
          <li key={b.id} className="flex items-center gap-3 px-4 py-3" data-testid={`blocked-row-${b.id}`}>
            <Ban className="h-4 w-4 text-[#EF4444] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm text-white">{b.ip}</p>
              <p className="text-xs text-[#64748B] truncate">{b.reason || "Sem motivo"} · {b.created_by} · {ago(b.created_at)}</p>
            </div>
            <button onClick={() => remove(b)} data-testid={`unblock-${b.id}`} title="Desbloquear"
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[#94A3B8] hover:text-white hover:bg-[#1D212E]">
              <ShieldOff className="h-3.5 w-3.5" /> Desbloquear
            </button>
          </li>
        ))}
        {loaded && items.length === 0 && <li><Empty testId="blocked-empty">Nenhum IP bloqueado.</Empty></li>}
      </ul>
    </Shell>
  );
};

