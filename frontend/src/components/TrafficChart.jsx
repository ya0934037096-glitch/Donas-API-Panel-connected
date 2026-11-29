import { useEffect, useState, useCallback } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { TrendingUp, Users, MousePointer2, Database, Calendar } from "lucide-react";
import { api } from "@/lib/api";

const RANGE_OPTIONS = [
  { value: 7, label: "7d" },
  { value: 14, label: "14d" },
  { value: 30, label: "30d" },
];

function fmtDate(d) {
  if (!d) return "";
  const [, m, day] = d.split("-");
  return `${day}/${m}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#262B3D] bg-[#0C0E16]/95 backdrop-blur-sm px-3 py-2 shadow-xl">
      <p className="font-mono text-[10px] text-[#64748B] mb-1.5">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-xs">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-[#94A3B8]">{p.name}</span>
          <span className="font-mono font-bold text-white ml-auto">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, testId }) {
  return (
    <div data-testid={testId} className="flex items-center gap-3 bg-[#0A0C12] rounded-lg px-3 py-2.5 border border-[#161926]">
      <div className="rounded-lg p-1.5" style={{ background: `${color}15` }}>
        <Icon className="h-4 w-4" style={{ color }} />
      </div>
      <div>
        <p className="font-mono text-[9px] tracking-[0.16em] text-[#475569] uppercase">{label}</p>
        <p className="font-mono text-lg font-bold text-white leading-tight">{value}</p>
      </div>
    </div>
  );
}

export function TrafficChart() {
  const [data, setData] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    api.get("/dashboard/analytics", { params: { days } })
      .then((r) => { setData(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [days]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const series = data?.series || [];
  const totals = data?.totals || { visitors: 0, clicks: 0, data: 0 };

  return (
    <div className="panel p-5 rise" data-testid="traffic-chart" style={{ animationDelay: "380ms" }}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#A855F7]" />
          <span className="font-mono text-[10px] tracking-[0.16em] text-[#94A3B8] uppercase font-semibold">
            Tráfego Geral
          </span>
        </div>

        <div className="flex items-center gap-1" data-testid="chart-range-selector">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDays(opt.value)}
              data-testid={`chart-range-${opt.value}`}
              className={`rounded-full px-2.5 py-1 text-[10px] font-mono font-semibold border transition-all ${
                days === opt.value
                  ? "border-[#A855F7]/40 bg-[#A855F7]/12 text-[#A855F7]"
                  : "border-[#1D212E] text-[#475569] hover:text-[#94A3B8] hover:border-[#262B3D]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2.5 mb-5">
        <StatCard icon={Users} label="Visitantes" value={totals.visitors} color="#A855F7" testId="chart-stat-visitors" />
        <StatCard icon={MousePointer2} label="Clicks" value={totals.clicks} color="#06B6D4" testId="chart-stat-clicks" />
        <StatCard icon={Database} label="Dados" value={totals.data} color="#10B981" testId="chart-stat-data" />
      </div>

      {/* Chart */}
      {loading ? (
        <div className="h-[220px] flex items-center justify-center">
          <span className="text-[#475569] text-sm">Carregando...</span>
        </div>
      ) : series.length === 0 ? (
        <div className="h-[220px] flex flex-col items-center justify-center gap-2">
          <Calendar className="h-8 w-8 text-[#262B3D]" />
          <p className="text-sm text-[#475569]">Nenhum dado no período selecionado.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={series} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gVisitors" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#A855F7" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#A855F7" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gClicks" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gData" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1D212E" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={fmtDate}
              tick={{ fill: "#475569", fontSize: 10, fontFamily: "monospace" }}
              axisLine={{ stroke: "#1D212E" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#475569", fontSize: 10, fontFamily: "monospace" }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              iconType="circle"
              iconSize={6}
              wrapperStyle={{ fontSize: 10, fontFamily: "monospace", color: "#64748B", paddingTop: 8 }}
            />
            <Area type="monotone" dataKey="visitors" name="Visitantes" stroke="#A855F7" strokeWidth={2}
              fill="url(#gVisitors)" dot={false} activeDot={{ r: 4, fill: "#A855F7", stroke: "#0C0E16", strokeWidth: 2 }} />
            <Area type="monotone" dataKey="clicks" name="Clicks" stroke="#06B6D4" strokeWidth={1.5}
              fill="url(#gClicks)" dot={false} activeDot={{ r: 3, fill: "#06B6D4", stroke: "#0C0E16", strokeWidth: 2 }} />
            <Area type="monotone" dataKey="data" name="Dados" stroke="#10B981" strokeWidth={1.5}
              fill="url(#gData)" dot={false} activeDot={{ r: 3, fill: "#10B981", stroke: "#0C0E16", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
