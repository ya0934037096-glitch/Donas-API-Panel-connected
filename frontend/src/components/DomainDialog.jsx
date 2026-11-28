import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EMPTY = { name: "", environment: "Produção", project_ids: [], ssl: true, active: true, notes: "" };

const Field = ({ label, children }) => (
  <div className="space-y-2">
    <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">{label}</Label>
    {children}
  </div>
);

export const DomainDialog = ({ open, onOpenChange, initial, onSave, projects = [], defaultProjectIds = [] }) => {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const defaults = useRef(defaultProjectIds);
  defaults.current = defaultProjectIds;
  useEffect(() => {
    if (open) setForm(initial ? { ...EMPTY, ...initial } : { ...EMPTY, project_ids: defaults.current });
  }, [open, initial]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (id) => setForm((f) => ({ ...f, project_ids: f.project_ids.includes(id) ? f.project_ids.filter((x) => x !== id) : [...f.project_ids, id] }));
  const visibleIds = new Set(projects.map((p) => p.id));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { name, environment, ssl, active, notes } = form;
    const project_ids = form.project_ids.filter((id) => visibleIds.has(id));
    await onSave({ name, environment, project_ids, ssl, active, notes }).finally(() => setBusy(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#0F1117] border-[#262B3D] sm:max-w-lg" data-testid="domain-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{initial ? "Editar domínio" : "Novo domínio"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <Field label="Domínio">
            <Input data-testid="domain-name-input" value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder="api.seudominio.com.br" required minLength={3} className="bg-[#08090D] font-mono" />
          </Field>
          <Field label="Ambiente">
            <Select value={form.environment} onValueChange={set("environment")}>
              <SelectTrigger data-testid="domain-env-select" className="bg-[#08090D]"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-[#161922] border-[#262B3D]">
                <SelectItem value="Produção">Produção</SelectItem>
                <SelectItem value="Homologação">Homologação</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Projetos">
            <div className="flex flex-wrap gap-2" data-testid="domain-projects">
              {projects.map((p) => {
                const on = form.project_ids.includes(p.id);
                return (
                  <button type="button" key={p.id} onClick={() => toggle(p.id)} data-testid={`domain-project-${p.slug}`}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-mono tracking-wider border transition"
                    style={on ? { color: p.color, borderColor: `${p.color}88`, background: `${p.color}18` } : { color: "#64748B", borderColor: "#262B3D" }}>
                    {on ? <Check className="h-3 w-3" /> : <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />}{p.name}
                  </button>
                );
              })}
              {projects.length === 0 && <p className="text-xs text-[#64748B]">Nenhum projeto disponível.</p>}
            </div>
          </Field>
          <div className="flex gap-8">
            <label className="flex items-center gap-3 text-sm"><Switch data-testid="domain-ssl-switch" checked={form.ssl} onCheckedChange={set("ssl")} /> SSL</label>
            <label className="flex items-center gap-3 text-sm"><Switch data-testid="domain-active-switch" checked={form.active} onCheckedChange={set("active")} /> Ativo</label>
          </div>
          <Field label="Observações">
            <Input data-testid="domain-notes-input" value={form.notes} onChange={(e) => set("notes")(e.target.value)} placeholder="Opcional" className="bg-[#08090D]" />
          </Field>
          <DialogFooter>
            <button type="button" onClick={() => onOpenChange(false)} data-testid="domain-cancel-btn" className="px-4 py-2 rounded-lg text-sm border border-[#262B3D] text-[#94A3B8] hover:text-white">Cancelar</button>
            <button type="submit" disabled={busy} data-testid="domain-save-btn" className="px-5 py-2 rounded-lg text-sm bg-[#9333EA] hover:bg-[#7E22CE] text-white font-medium disabled:opacity-60">Salvar</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
