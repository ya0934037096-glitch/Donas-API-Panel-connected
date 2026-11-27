import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, User, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { IMAGES, errMsg } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(identifier, password);
      toast.success("Acesso liberado. Bem-vindo ao laboratório.");
      nav("/");
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.25fr_1fr] bg-[#08090D]">
      <div className="relative hidden lg:block overflow-hidden noise">
        <img src={IMAGES.staff} alt="Donatello" className="absolute inset-0 w-full h-full object-cover object-center scale-105" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090D]/30 via-[#08090D]/40 to-[#08090D]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-transparent to-[#08090D]/60" />
        <div className="relative h-full flex flex-col justify-between p-14">
          <div className="flex items-center gap-3 rise">
            <div className="h-2 w-10 mask-stripe rounded-full" />
            <span className="font-mono text-[11px] tracking-[0.35em] text-[#C4B5FD]">LAB // DONAS</span>
          </div>
          <div className="max-w-3xl rise" style={{ animationDelay: "120ms" }}>
            <p className="font-mono text-xs tracking-[0.3em] text-[#10B981] mb-5">SISTEMAS CONECTADOS</p>
            <h1 className="font-display text-5xl xl:text-6xl font-bold leading-[1.02] text-white">
              Inteligência<br />é a melhor<br /><span className="text-[#A855F7]">arma.</span>
            </h1>
            <p className="mt-6 text-[#94A3B8] text-sm 2xl:text-base">
              Centro de comando para todo o seu universo digital:<br className="hidden lg:block" /> sistemas, integrações, serviços, domínios e muito mais — com a precisão de um engenheiro ninja.
            </p>
          </div>
        </div>
      </div>

      <div className="relative flex items-center justify-center p-6 sm:p-12 grid-bg">
        <form onSubmit={submit} className="w-full max-w-sm rise" style={{ animationDelay: "200ms" }} data-testid="login-form">
          <div className="flex items-center gap-3 mb-12">
            <div className="h-11 w-11 rounded-xl overflow-hidden ring-1 ring-[#A855F7]/50">
              <img src={IMAGES.eyes} alt="" className="h-full w-full object-cover object-[40%_50%] scale-150" />
            </div>
            <div>
              <p className="font-display text-xl font-bold tracking-tight text-white">DONAS</p>
              <p className="font-mono text-[10px] tracking-[0.25em] text-[#A855F7]">API PANEL CONNECTED</p>
            </div>
          </div>

          <h2 className="font-display text-3xl font-semibold text-white">Entrar</h2>
          <p className="text-sm text-[#94A3B8] mt-2 mb-8">Use seu e-mail ou nome de usuário.</p>

          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="identifier" className="font-mono text-[11px] tracking-widest text-[#94A3B8]">LOGIN</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                <Input id="identifier" data-testid="login-identifier-input" value={identifier} onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="email ou usuário" className="pl-10 h-12 bg-[#0F1117] border-[#262B3D] focus-visible:ring-[#A855F7]" required autoComplete="username" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="font-mono text-[11px] tracking-widest text-[#94A3B8]">SENHA</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                <Input id="password" type="password" data-testid="login-password-input" value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" className="pl-10 h-12 bg-[#0F1117] border-[#262B3D] focus-visible:ring-[#A855F7]" required autoComplete="current-password" />
              </div>
            </div>
            {error && <p data-testid="login-error" className="text-sm text-[#EF4444]">{error}</p>}
            <button type="submit" disabled={busy} data-testid="login-submit-button"
              className="group w-full h-12 rounded-xl bg-[#9333EA] hover:bg-[#7E22CE] text-white font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-60 shadow-[0_10px_40px_-12px_rgba(147,51,234,0.8)]">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Acessar painel <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></>}
            </button>
          </div>
          <p className="mt-10 flex items-center gap-2 text-xs text-[#64748B]"><ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" /> Conexão protegida · sessão de 7 dias</p>
        </form>
      </div>
    </div>
  );
}
