import { useState } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { Zap, RefreshCw, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";

export const IntegrationCard = ({ name, tagline, color, image, stats, series, actionLabel, delay = 0 }) => {
  const [busy, setBusy] = useState(false);
  const slug = name.toLowerCase();

  const runAction = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      toast.success(`${name}: ${actionLabel.toLowerCase()} concluído (simulação)`);
    }, 1100);
  };

  return (
    <div data-testid={`${slug}-card`} className="panel panel-hover relative overflow-hidden rise" style={{ animationDelay: `${delay}ms` }}>
      <img src={image} alt="" className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-25 [mask-image:linear-gradient(to_left,black,transparent)]" />
      <div className="absolute -top-24 -left-24 h-64 w-64 rounded-full blur-3xl opacity-25" style={{ background: color }} />
      <div className="relative p-7">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#64748B]">INTEGRAÇÃO</p>
            <h3 data-testid={`${slug}-card-title`} className="font-display text-4xl font-bold mt-1 text-white tracking-tight">{name}</h3>
            <p className="text-sm text-[#94A3B8] mt-1">{tagline}</p>
          </div>
          <span data-testid={`${slug}-status-badge`} className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs border" style={{ color, borderColor: `${color}55`, background: `${color}15` }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} /> Conectado
          </span>
        </div>

        <div className="h-20 -mx-2 mt-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series}>
              <defs>
                <linearGradient id={`g-${slug}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.5} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#g-${slug})`} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-[#1D212E]">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="font-mono text-[10px] tracking-widest text-[#64748B] uppercase">{s.label}</p>
              <p className="font-display text-xl font-semibold text-white mt-1">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={runAction} disabled={busy} data-testid={`${slug}-action-btn`}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60" style={{ background: color }}>
            {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}{actionLabel}
          </button>
          <button data-testid={`${slug}-details-btn`} onClick={() => toast(`${name}: detalhes em breve`)}
            className="flex items-center gap-1 rounded-lg px-4 py-2 text-sm text-[#94A3B8] border border-[#262B3D] hover:text-white hover:border-[#475569] transition-colors">
            Detalhes <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
