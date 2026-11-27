import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const Field = ({ label, children }) => (
  <div className="space-y-2">
    <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">{label}</Label>
    {children}
  </div>
);
const btn = "px-5 py-2.5 rounded-lg text-sm bg-[#9333EA] hover:bg-[#7E22CE] text-white font-medium transition-colors disabled:opacity-50";

const PanelSettings = ({ isMaster }) => {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/settings").then((r) => setS(r.data)); }, []);
  if (!s) return null;
  const set = (k) => (v) => setS((p) => ({ ...p, [k]: v }));
  const save = async () => {
    try { await api.put("/settings", s); toast.success("Configurações salvas"); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div className="panel p-7 space-y-6 max-w-2xl">
      <Field label="Nome do painel"><Input data-testid="settings-panel-name" disabled={!isMaster} value={s.panel_name} onChange={(e) => set("panel_name")(e.target.value)} className="bg-[#08090D]" /></Field>
      <Field label="Fuso horário"><Input data-testid="settings-timezone" disabled={!isMaster} value={s.timezone} onChange={(e) => set("timezone")(e.target.value)} className="bg-[#08090D] font-mono" /></Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Webhook PDAX"><Input data-testid="settings-pdax-webhook" disabled={!isMaster} value={s.pdax_webhook} onChange={(e) => set("pdax_webhook")(e.target.value)} placeholder="https://..." className="bg-[#08090D] font-mono" /></Field>
        <Field label="Webhook BLING"><Input data-testid="settings-bling-webhook" disabled={!isMaster} value={s.bling_webhook} onChange={(e) => set("bling_webhook")(e.target.value)} placeholder="https://..." className="bg-[#08090D] font-mono" /></Field>
      </div>
      <div className="flex flex-wrap gap-8">
        <label className="flex items-center gap-3 text-sm"><Switch data-testid="settings-notifications" disabled={!isMaster} checked={s.notifications} onCheckedChange={set("notifications")} /> Notificações</label>
        <label className="flex items-center gap-3 text-sm"><Switch data-testid="settings-compact" disabled={!isMaster} checked={s.compact} onCheckedChange={set("compact")} /> Modo compacto</label>
      </div>
      {isMaster ? <button onClick={save} data-testid="settings-save-btn" className={btn}>Salvar alterações</button>
        : <p data-testid="settings-readonly-note" className="text-sm text-[#F59E0B]">Somente o usuário master pode alterar estas configurações.</p>}
    </div>
  );
};

const Security = () => {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/auth/change-password", { current_password: cur, new_password: next });
      toast.success("Senha alterada"); setCur(""); setNext("");
    } catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <form onSubmit={submit} className="panel p-7 space-y-5 max-w-md">
      <Field label="Senha atual"><Input type="password" data-testid="current-password-input" value={cur} onChange={(e) => setCur(e.target.value)} required className="bg-[#08090D]" /></Field>
      <Field label="Nova senha (mín. 8)"><Input type="password" data-testid="new-password-input" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} className="bg-[#08090D]" /></Field>
      <button type="submit" data-testid="change-password-btn" className={btn}>Alterar senha</button>
    </form>
  );
};

const Users = () => {
  const [users, setUsers] = useState([]);
  useEffect(() => { api.get("/users").then((r) => setUsers(r.data)); }, []);
  return (
    <div className="panel divide-y divide-[#1D212E] max-w-2xl" data-testid="users-list">
      {users.map((u) => (
        <div key={u.id} className="flex items-center gap-4 p-5">
          <div className="h-10 w-10 rounded-full bg-[#9333EA]/20 grid place-items-center font-display font-bold text-[#C4B5FD]">{u.name[0]}</div>
          <div className="flex-1">
            <p className="text-sm text-white">{u.name}</p>
            <p className="font-mono text-xs text-[#64748B]">{u.email || u.username}</p>
          </div>
          <span className={`font-mono text-[10px] tracking-widest uppercase px-2 py-1 rounded ${u.role === "master" ? "text-[#C4B5FD] bg-[#9333EA]/15" : "text-[#6EE7B7] bg-[#10B981]/10"}`}>{u.role}</span>
        </div>
      ))}
    </div>
  );
};

export default function Settings() {
  const { user } = useAuth();
  return (
    <div className="space-y-8">
      <div className="rise">
        <p className="font-mono text-[11px] tracking-[0.3em] text-[#A855F7]">SISTEMA</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-2">Configurações</h1>
      </div>
      <Tabs defaultValue="painel" className="rise" style={{ animationDelay: "100ms" }}>
        <TabsList className="bg-[#0F1117] border border-[#262B3D] mb-6">
          <TabsTrigger value="painel" data-testid="tab-panel">Painel</TabsTrigger>
          <TabsTrigger value="seguranca" data-testid="tab-security">Segurança</TabsTrigger>
          <TabsTrigger value="usuarios" data-testid="tab-users">Usuários</TabsTrigger>
        </TabsList>
        <TabsContent value="painel"><PanelSettings isMaster={user?.role === "master"} /></TabsContent>
        <TabsContent value="seguranca"><Security /></TabsContent>
        <TabsContent value="usuarios"><Users /></TabsContent>
      </Tabs>
    </div>
  );
}
