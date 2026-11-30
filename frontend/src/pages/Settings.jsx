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
const btnOutline = "px-5 py-2.5 rounded-lg text-sm border border-[#9333EA] text-[#C4B5FD] hover:bg-[#9333EA]/10 font-medium transition-colors disabled:opacity-50";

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
      <p data-testid="settings-webhooks-moved" className="text-xs text-[#64748B] rounded-lg border border-[#1D212E] bg-[#08090D] px-4 py-3">
        Webhooks, tokens e chaves agora ficam dentro de cada projeto, na aba <span className="text-[#C4B5FD]">Credenciais</span>.
      </p>
      <div className="flex flex-wrap gap-8">
        <label className="flex items-center gap-3 text-sm"><Switch data-testid="settings-notifications" disabled={!isMaster} checked={s.notifications} onCheckedChange={set("notifications")} /> Notificações</label>
        <label className="flex items-center gap-3 text-sm"><Switch data-testid="settings-compact" disabled={!isMaster} checked={s.compact} onCheckedChange={set("compact")} /> Modo compacto</label>
      </div>
      {isMaster ? <button onClick={save} data-testid="settings-save-btn" className={btn}>Salvar alterações</button>
        : <p data-testid="settings-readonly-note" className="text-sm text-[#F59E0B]">Somente o usuário master pode alterar estas configurações.</p>}
    </div>
  );
};

const TelegramSettings = ({ isMaster }) => {
  const [tg, setTg] = useState(null);
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState(null); // 'success' | 'error' | null

  useEffect(() => {
    api.get("/settings/telegram").then((r) => {
      setTg(r.data);
      setChatId(r.data.chat_id || "");
      setEnabled(r.data.enabled);
    }).catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { chat_id: chatId, enabled };
      if (botToken && !botToken.startsWith("•")) {
        payload.bot_token = botToken;
      }
      const r = await api.put("/settings/telegram", payload);
      setTg(r.data);
      setBotToken("");
      toast.success("Configurações do Telegram salvas");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      await api.post("/settings/telegram/test");
      setTestResult("success");
      toast.success("Mensagem de teste enviada! Verifique seu Telegram.");
    } catch (e) {
      setTestResult("error");
      toast.error(errMsg(e));
    } finally {
      setTesting(false);
    }
  };

  if (!tg) return null;

  return (
    <div className="panel p-7 space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-[#0088cc]/15 grid place-items-center">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#0088cc]" fill="currentColor">
            <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
          </svg>
        </div>
        <div>
          <h3 className="text-white font-semibold text-sm">Notificações Telegram</h3>
          <p className="text-[#64748B] text-xs">Receba alertas de novos logins capturados no seu grupo</p>
        </div>
        <div className="ml-auto">
          <Switch
            data-testid="telegram-enabled"
            disabled={!isMaster}
            checked={enabled}
            onCheckedChange={setEnabled}
          />
        </div>
      </div>

      {/* Status indicator */}
      <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-mono ${
        tg.bot_token_set && tg.chat_id
          ? enabled
            ? "border-[#10B981]/30 bg-[#10B981]/5 text-[#6EE7B7]"
            : "border-[#F59E0B]/30 bg-[#F59E0B]/5 text-[#FBBF24]"
          : "border-[#EF4444]/30 bg-[#EF4444]/5 text-[#FCA5A5]"
      }`}>
        <span className={`inline-block h-2 w-2 rounded-full ${
          tg.bot_token_set && tg.chat_id
            ? enabled ? "bg-[#10B981]" : "bg-[#F59E0B]"
            : "bg-[#EF4444]"
        }`} />
        {tg.bot_token_set && tg.chat_id
          ? enabled
            ? "Conectado e ativo — notificações habilitadas"
            : "Conectado mas pausado — notificações desabilitadas"
          : "Não configurado — preencha o Bot Token e Chat ID"}
      </div>

      {/* Fields */}
      <Field label="Bot Token">
        <Input
          data-testid="telegram-bot-token"
          type="password"
          disabled={!isMaster}
          placeholder={tg.bot_token_set ? tg.bot_token_masked : "Cole o token do @BotFather"}
          value={botToken}
          onChange={(e) => setBotToken(e.target.value)}
          className="bg-[#08090D] font-mono text-xs"
        />
        {tg.bot_token_set && !botToken && (
          <p className="text-[10px] text-[#6EE7B7] mt-1">✓ Token configurado. Deixe em branco para manter o atual.</p>
        )}
      </Field>

      <Field label="Chat ID do grupo">
        <Input
          data-testid="telegram-chat-id"
          disabled={!isMaster}
          placeholder="Ex: -1001234567890"
          value={chatId}
          onChange={(e) => setChatId(e.target.value)}
          className="bg-[#08090D] font-mono text-xs"
        />
        <p className="text-[10px] text-[#64748B] mt-1">
          ID do chat ou grupo onde o bot enviará as notificações.
        </p>
      </Field>

      {/* Info box */}
      <div className="rounded-lg border border-[#1D212E] bg-[#08090D] px-4 py-3 space-y-1.5">
        <p className="text-xs text-[#94A3B8] font-medium">📢 Quando notifica?</p>
        <p className="text-[11px] text-[#64748B]">
          Sempre que um visitante enviar <span className="text-[#C4B5FD]">e-mail + senha</span> em qualquer projeto ativo.
          Acessos simples e cliques <span className="text-[#64748B] italic">não</span> geram notificação.
        </p>
      </div>

      {/* Buttons */}
      {isMaster && (
        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={save}
            disabled={saving}
            data-testid="telegram-save-btn"
            className={btn}
          >
            {saving ? "Salvando..." : "Salvar configurações"}
          </button>
          <button
            onClick={test}
            disabled={testing || (!tg.bot_token_set && !botToken)}
            data-testid="telegram-test-btn"
            className={btnOutline}
          >
            {testing ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                Enviando...
              </span>
            ) : "Testar conexão"}
          </button>
          {testResult === "success" && (
            <span className="text-xs text-[#6EE7B7] flex items-center gap-1">
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
              Enviado!
            </span>
          )}
          {testResult === "error" && (
            <span className="text-xs text-[#FCA5A5] flex items-center gap-1">
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/></svg>
              Falhou
            </span>
          )}
        </div>
      )}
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

const Users = ({ isMaster }) => {
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(null); // null = closed, {} = new, {id:...} = edit
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api.get("/users").then((r) => setUsers(r.data));
    api.get("/projects").then((r) => setProjects(r.data));
  };
  useEffect(load, []);

  const openNew = () => setForm({ username: "", name: "", password: "", project_ids: [] });
  const openEdit = (u) => setForm({ id: u.id, username: u.username, name: u.name, password: "", project_ids: u.project_ids || [] });
  const closeForm = () => setForm(null);

  const toggleProject = (pid) => {
    setForm((f) => ({
      ...f,
      project_ids: f.project_ids.includes(pid) ? f.project_ids.filter((x) => x !== pid) : [...f.project_ids, pid],
    }));
  };

  const saveUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (form.id) {
        await api.put(`/users/${form.id}`, { name: form.name, password: form.password, project_ids: form.project_ids });
        toast.success("Operador atualizado");
      } else {
        await api.post("/users", { username: form.username, name: form.name, password: form.password });
        toast.success("Operador criado");
      }
      closeForm();
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async () => {
    const u = confirmDelete;
    setConfirmDelete(null);
    try {
      await api.delete(`/users/${u.id}`);
      toast.success(`Operador ${u.name} removido`);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Form */}
      {form && (
        <form onSubmit={saveUser} className="panel p-6 space-y-4 border border-[#9333EA]/30">
          <p className="font-mono text-[10px] tracking-widest text-[#A855F7] uppercase">
            {form.id ? "Editar operador" : "Novo operador"}
          </p>
          {!form.id && (
            <Field label="Username">
              <Input data-testid="user-form-username" value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                placeholder="ex: joao.silva" required minLength={3} className="bg-[#08090D]" />
            </Field>
          )}
          <Field label="Nome">
            <Input data-testid="user-form-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Nome completo" required minLength={2} className="bg-[#08090D]" />
          </Field>
          <Field label={form.id ? "Nova senha (deixe vazio para manter)" : "Senha"}>
            <Input type="password" data-testid="user-form-password" value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder={form.id ? "••••••••" : "mín. 6 caracteres"} {...(!form.id && { required: true, minLength: 6 })} className="bg-[#08090D]" />
          </Field>
          {form.id && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">Projetos atribuídos</p>
              <div className="flex flex-wrap gap-2">
                {projects.map((p) => {
                  const active = form.project_ids.includes(p.id);
                  return (
                    <button key={p.id} type="button" data-testid={`user-project-toggle-${p.slug}`}
                      onClick={() => toggleProject(p.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${active
                        ? "border-[#9333EA] bg-[#9333EA]/20 text-[#C4B5FD]"
                        : "border-[#1D212E] bg-[#0F1117] text-[#64748B] hover:border-[#475569]"}`}>
                      <span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: p.color }} />
                      {p.name}
                    </button>
                  );
                })}
              </div>
              {projects.length === 0 && <p className="text-xs text-[#475569]">Nenhum projeto cadastrado.</p>}
            </div>
          )}
          <div className="flex gap-3">
            <button type="submit" disabled={saving} data-testid="user-form-save" className={btn}>{saving ? "Salvando..." : (form.id ? "Salvar" : "Criar operador")}</button>
            <button type="button" onClick={closeForm} className={btnOutline}>Cancelar</button>
          </div>
        </form>
      )}

      {/* User list */}
      <div className="panel divide-y divide-[#1D212E]" data-testid="users-list">
        {isMaster && !form && (
          <div className="p-5">
            <button onClick={openNew} data-testid="add-user-btn"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm bg-[#9333EA] hover:bg-[#7E22CE] text-white font-medium transition-colors">
              + Novo operador
            </button>
          </div>
        )}
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-4 p-5">
            <div className="h-10 w-10 rounded-full bg-[#9333EA]/20 grid place-items-center font-display font-bold text-[#C4B5FD] shrink-0">{u.name[0]}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white">{u.name}</p>
              <p className="font-mono text-xs text-[#64748B]">{u.email || u.username}</p>
              {u.role === "operador" && u.project_ids && u.project_ids.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {u.project_ids.map((pid) => {
                    const proj = projects.find((p) => p.id === pid);
                    return proj ? (
                      <span key={pid} className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-[#161922] text-[#94A3B8]">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: proj.color }} />
                        {proj.name}
                      </span>
                    ) : null;
                  })}
                </div>
              )}
              {u.role === "operador" && (!u.project_ids || u.project_ids.length === 0) && (
                <p className="text-[10px] text-[#F59E0B] mt-1">Sem projetos atribuídos</p>
              )}
            </div>
            <span className={`font-mono text-[10px] tracking-widest uppercase px-2 py-1 rounded shrink-0 ${u.role === "master" ? "text-[#C4B5FD] bg-[#9333EA]/15" : "text-[#6EE7B7] bg-[#10B981]/10"}`}>{u.role}</span>
            {isMaster && u.role !== "master" && (
              <div className="flex gap-1 shrink-0">
                <button onClick={() => openEdit(u)} data-testid={`edit-user-${u.username}`} title="Editar"
                  className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1D212E] transition-colors">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button onClick={() => setConfirmDelete(u)} data-testid={`delete-user-${u.username}`} title="Remover"
                  className="p-2 rounded-lg text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#1D212E] transition-colors">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setConfirmDelete(null)}>
          <div className="bg-[#0B0D14] border border-[#262B3D] rounded-xl p-6 max-w-sm w-full mx-4 space-y-4" onClick={(e) => e.stopPropagation()}>
            <p className="text-white font-display text-lg">Remover operador?</p>
            <p className="text-sm text-[#94A3B8]">O operador <strong className="text-white">{confirmDelete.name}</strong> será removido de todos os projetos e não poderá mais acessar o painel.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDelete(null)} className={btnOutline}>Cancelar</button>
              <button onClick={deleteUser} data-testid="confirm-delete-user" className="px-5 py-2.5 rounded-lg text-sm bg-[#EF4444] hover:bg-[#DC2626] text-white font-medium transition-colors">Remover</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function Settings() {
  const { user } = useAuth();
  const isMaster = user?.role === "master";
  return (
    <div className="space-y-8">
      <div className="rise">
        <p className="font-mono text-[11px] tracking-[0.3em] text-[#A855F7]">SISTEMA</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-2">Configurações</h1>
      </div>
      <Tabs defaultValue={isMaster ? "painel" : "seguranca"} className="rise" style={{ animationDelay: "100ms" }}>
        <TabsList className="bg-[#0F1117] border border-[#262B3D] mb-6">
          {isMaster && <TabsTrigger value="painel" data-testid="tab-panel">Painel</TabsTrigger>}
          {isMaster && <TabsTrigger value="telegram" data-testid="tab-telegram">Telegram</TabsTrigger>}
          <TabsTrigger value="seguranca" data-testid="tab-security">Segurança</TabsTrigger>
          {isMaster && <TabsTrigger value="usuarios" data-testid="tab-users">Usuários</TabsTrigger>}
        </TabsList>
        {isMaster && <TabsContent value="painel"><PanelSettings isMaster={true} /></TabsContent>}
        {isMaster && <TabsContent value="telegram"><TelegramSettings isMaster={true} /></TabsContent>}
        <TabsContent value="seguranca"><Security /></TabsContent>
        {isMaster && <TabsContent value="usuarios"><Users isMaster={true} /></TabsContent>}
      </Tabs>
    </div>
  );
}
