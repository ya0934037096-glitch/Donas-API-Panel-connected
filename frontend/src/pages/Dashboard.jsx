import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Globe, Gauge, ShieldCheck, Radio } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, IMAGES } from "@/lib/api";
import { IntegrationCard } from "@/components/IntegrationCard";

const wave = (seed) => Array.from({ length: 24 }, (_, i) => ({ v: 40 + Math.round(Math.sin(i / 2 + seed) * 18 + Math.cos(i * seed) * 10 + i) }));

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
};

const ACTIVITY = [
  { t: "21:42", src: "BLING", msg: "Estoque sincronizado · 128 produtos", c: "#EC4899" },
  { t: "21:38", src: "PDAX", msg: "Token renovado com sucesso", c: "#8B5CF6" },
  { t: "21:30", src: "DOMÍNIO", msg: "SSL verificado · api.donas.com.br", c: "#10B981" },
  { t: "21:12", src: "BLING", msg: "Webhook de pedido recebido #4821", c: "#EC4899" },
];

const Kpi = ({ icon: Icon, label, value, sub, id, delay }) => (
  <div data-testid={id} className="panel p-5 rise" style={{ animationDelay: `${delay}ms` }}>
    <div className="flex items-center justify-between">
      <p className="font-mono text-[10px] tracking-[0.2em] text-[#64748B] uppercase">{label}</p>
      <Icon className="h-4 w-4 text-[#A855F7]" />
    </div>
    <p className="font-display text-3xl font-bold text-white mt-3">{value}</p>
    <p className="text-xs text-[#10B981] mt-1">{sub}</p>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [domains, setDomains] = useState([]);
  useEffect(() => { api.get("/domains").then((r) => setDomains(r.data)); }, []);
  const active = domains.filter((d) => d.active).length;

  return (
    <div className="space-y-8">
      <section data-testid="dashboard-hero" className="relative overflow-hidden rounded-2xl border border-[#262B3D] min-h-[240px] noise rise">
        <img src={IMAGES.portrait} alt="Donatello" className="absolute right-0 top-0 h-full w-2/3 object-cover object-[50%_18%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090D] via-[#08090D]/85 to-[#08090D]/10" />
        <div className="relative p-8 lg:p-10 max-w-xl">
          <p className="font-mono text-[11px] tracking-[0.3em] text-[#A855F7]">CENTRO DE COMANDO</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-3 leading-tight" data-testid="dashboard-greeting">{greeting()}, {user?.name?.split(" ")[0]}.</h1>
          <p className="text-[#94A3B8] mt-3">Conexões ativas e estáveis. Tudo pronto no laboratório.</p>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi id="kpi-domains" icon={Globe} label="Domínios ativos" value={`${active}/${domains.length}`} sub="cadastrados no painel" delay={80} />
        <Kpi id="kpi-latency" icon={Gauge} label="Latência média" value="42ms" sub="−6ms nas últimas 24h" delay={140} />
        <Kpi id="kpi-success" icon={ShieldCheck} label="Taxa de sucesso" value="99,94%" sub="estável" delay={200} />
        <Kpi id="kpi-requests" icon={Radio} label="Requisições" value="2,4M" sub="+12% no mês" delay={260} />
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <IntegrationCard name="PDAX" tagline="Exchange · ordens e tokens" color="#8B5CF6" image={IMAGES.eye} series={wave(1.3)} actionLabel="Testar ping" delay={320}
          stats={[{ label: "Endpoints", value: "12" }, { label: "Ordens/h", value: "1.284" }, { label: "Token", value: "29 dias" }]} />
        <IntegrationCard name="BLING" tagline="ERP · estoque e pedidos" color="#EC4899" image={IMAGES.city} series={wave(2.1)} actionLabel="Sincronizar" delay={400}
          stats={[{ label: "Produtos", value: "3.902" }, { label: "Pedidos/dia", value: "486" }, { label: "Webhooks", value: "Ativos" }]} />
      </section>

      <section className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
        <div className="panel p-6 rise" style={{ animationDelay: "460ms" }} data-testid="activity-feed">
          <p className="font-mono text-[10px] tracking-[0.25em] text-[#64748B]">ATIVIDADE RECENTE</p>
          <ul className="mt-4 divide-y divide-[#1D212E]">
            {ACTIVITY.map((a) => (
              <li key={a.t + a.msg} className="flex items-center gap-4 py-3">
                <span className="font-mono text-xs text-[#64748B] w-12">{a.t}</span>
                <span className="font-mono text-[10px] tracking-widest px-2 py-0.5 rounded" style={{ color: a.c, background: `${a.c}18` }}>{a.src}</span>
                <span className="text-sm text-[#CBD5E1]">{a.msg}</span>
              </li>
            ))}
          </ul>
        </div>
        <Link to="/dominios" data-testid="dashboard-domains-link" className="panel panel-hover relative overflow-hidden min-h-[220px] block rise" style={{ animationDelay: "520ms" }}>
          <img src={IMAGES.city} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/50 to-transparent" />
          <div className="absolute bottom-0 p-6">
            <p className="font-mono text-[10px] tracking-[0.25em] text-[#F59E0B]">REDE</p>
            <p className="font-display text-2xl font-bold text-white mt-1">Gerenciar domínios →</p>
          </div>
        </Link>
      </section>
    </div>
  );
}
