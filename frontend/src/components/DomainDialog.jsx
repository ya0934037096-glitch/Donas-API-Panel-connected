import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EMPTY = { name: "", environment: "Produção", integration: "Ambos", ssl: true, active: true, notes: "" };

const Field = ({ label, children }) => (
  <div className="space-y-2">
    <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">{label}</Label>
    {children}
  </div>
);

export const DomainDialog = ({ open, onOpenChange, initial, onSave }) => {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setForm(initial ? { ...EMPTY, ...initial } : EMPTY); }, [open, initial]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { name, environment, integration, ssl, active, notes } = form;
    await onSave({ name, environment, integration, ssl, active, notes }).finally(() => setBusy(false));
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
          <div className="grid grid-cols-2 gap-4">
            <Field label="Ambiente">
              <Select value={form.environment} onValueChange={set("environment")}>
                <SelectTrigger data-testid="domain-env-select" className="bg-[#08090D]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#161922] border-[#262B3D]">
                  <SelectItem value="Produção">Produção</SelectItem>
                  <SelectItem value="Homologação">Homologação</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Integração">
              <Select value={form.integration} onValueChange={set("integration")}>
                <SelectTrigger data-testid="domain-integration-select" className="bg-[#08090D]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#161922] border-[#262B3D]">
                  <SelectItem value="PDAX">PDAX</SelectItem>
                  <SelectItem value="BLING">BLING</SelectItem>
                  <SelectItem value="Ambos">Ambos</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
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
