import { useEffect, useState } from "react";
import {
  Sun, Moon, Volume2, VolumeX, ShieldCheck, Globe, Ban, LogOut,
  Wifi, MousePointer2, Database, Trash2, Users, ArrowRight,
  Monitor, Smartphone, Apple, Chrome, Compass, Flame,
} from "lucide-react";
import { IMAGES } from "@/lib/api";
import { headerMetrics } from "@/lib/projects";

const OS_ICON = { windows: Monitor, apple: Apple, android: Smartphone };
const BROWSER_ICON = { chrome: Chrome, safari: Compass, firefox: Flame };

const NavItem = ({ icon: Icon, label, onClick, danger, active, color, testId }) => (
  <button
    onClick={onClick}
    data-testid={testId}
    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
      danger ? "text-[#FCA5A5] hover:bg-[#EF4444]/10" : "text-[#CBD5E1] hover:text-white hover:bg-[#1D212E]"
    }`}
    style={active ? { color } : undefined}
  >
    <Icon className="h-4 w-4" style={active ? { color } : undefined} /> {label}
  </button>
);

const StatCard = ({ children, testId }) => (
  <div data-testid={testId} className="panel p-3 flex flex-col">{children}</div>
);

export function ProjectHeader({ project, walletsCount, onAdmin, onDomains, onBlock, onExit, onWallets, onClicks }) {
  const p = project;
  const color = p.color || "#8B5CF6";
  const m = headerMetrics(p.slug);
  const wallets = walletsCount ?? p.wallets_count ?? 0;
  const [now, setNow] = useState(new Date());
  const [sound, setSound] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const time = now.toLocaleTimeString("pt-BR", { hour12: false });
  const date = now.toLocaleDateString("pt-BR");

  return (
    <div className="space-y-2.5" data-testid="project-header" style={{ "--pc": color }}>
      {/* top bar */}
      <div className="panel px-3 py-2 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2.5 mr-auto">
          <img src={IMAGES.logo} alt="" className="h-7 w-auto object-contain" />
          <div className="hidden md:block">
            <p className="font-display text-xs font-bold text-white leading-none">{p.name}</p>
            <p className="font-mono text-[8px] tracking-[0.2em] text-[#64748B] mt-0.5">PAINEL DO PROJETO</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#262B3D] bg-[#08090D]/60 px-2.5 py-1" data-testid="header-clock">
          <span className="font-mono text-xs text-white tabular-nums">{time}</span>
          <span className="h-3 w-px bg-[#262B3D]" />
          <span className="font-mono text-[11px] text-[#94A3B8]">{date}</span>
          <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: "#10B981" }} />
        </div>

        <button onClick={() => setDark((d) => !d)} data-testid="header-theme" title="Tema"
          className="p-1.5 rounded-lg text-[#CBD5E1] hover:text-white hover:bg-[#1D212E]">
          {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
        <button onClick={() => setSound((s) => !s)} data-testid="header-sound"
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs ${sound ? "text-[#10B981]" : "text-[#FCA5A5]"} hover:bg-[#1D212E]`}>
          {sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />} Som {sound ? "ON" : "OFF"}
        </button>

        <span className="h-4 w-px bg-[#262B3D] hidden lg:block" />
        <NavItem icon={ShieldCheck} label="Administração" onClick={onAdmin} testId="header-admin" />
        <NavItem icon={Globe} label="Domínios" onClick={onDomains} testId="header-domains" />
        <NavItem icon={Ban} label="BLOCK/IPS" onClick={onBlock} testId="header-block" />
        <NavItem icon={LogOut} label="Sair" onClick={onExit} danger testId="header-exit" />
      </div>

      {/* cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
        {/* visitantes */}
        <StatCard testId="card-visitors">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#94A3B8]">
              <Wifi className="h-3.5 w-3.5" style={{ color }} /> VISITANTES
            </span>
            <span className="flex items-center gap-1 text-[9px] text-[#10B981]"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" /> Live</span>
          </div>
          <ul className="mt-2 space-y-1">
            {[["Online", m.online, "#10B981"], ["Ausente", m.away, "#F59E0B"], ["Offline", m.offline, "#64748B"]].map(([label, val, c]) => (
              <li key={label} className="flex items-center justify-between rounded-md px-2.5 py-1" style={{ background: `${c}14` }}>
                <span className="font-mono text-base font-bold" style={{ color: c }}>{val}</span>
                <span className="text-[11px] text-[#94A3B8]">{label}</span>
              </li>
            ))}
          </ul>
        </StatCard>

        {/* clicks */}
        <StatCard testId="card-clicks">
          <div className="flex items-center justify-between">
            <MousePointer2 className="h-4 w-4" style={{ color }} />
            <Trash2 className="h-3.5 w-3.5 text-[#475569]" />
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-1.5">
            <p className="font-display text-3xl font-bold text-white leading-none">{m.clicks}</p>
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
            <Trash2 className="h-3.5 w-3.5 text-[#475569]" />
          </div>
          <div className="flex-1 grid grid-cols-2 py-1.5 divide-x divide-[#1D212E]">
            <div className="flex flex-col items-center justify-center">
              <p className="font-display text-2xl font-bold text-white leading-none">{m.data}</p>
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#64748B] mt-1">DADOS</p>
            </div>
            <div className="flex flex-col items-center justify-center">
              <p className="font-display text-2xl font-bold text-white leading-none" data-testid="card-wallets-count">{wallets}</p>
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#64748B] mt-1">WALLETS</p>
            </div>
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
          <ul className="mt-2 space-y-1.5">
            {m.access.map((a, i) => {
              const Os = OS_ICON[a.os] || Monitor;
              const Br = BROWSER_ICON[a.browser] || Compass;
              return (
                <li key={i} className="flex items-center gap-1.5 text-[11px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] shrink-0" />
                  <span>{a.flag}</span>
                  <span className="text-[#CBD5E1] truncate flex-1">{a.country} - {a.city}</span>
                  <Os className="h-3 w-3 text-[#64748B]" />
                  <Br className="h-3 w-3 text-[#64748B]" />
                </li>
              );
            })}
          </ul>
        </StatCard>
      </div>
      <p className="flex items-center gap-1.5 font-mono text-[8px] tracking-widest text-[#475569]">
        <ArrowRight className="h-2.5 w-2.5" /> VISITANTES, CLICKS, DADOS E ACESSOS SÃO DADOS DE EXEMPLO ATÉ O RASTREAMENTO SER LIGADO
      </p>
    </div>
  );
}
