import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const KINDS = ["URL", "Token", "Webhook", "Chave", "Senha", "Outro"];
const EMPTY = { label: "", kind: "Token", value: "" };

export const CredentialDialog = ({ open, onOpenChange, initial, onSave }) => {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setForm(initial ? { label: initial.label, kind: initial.kind, value: "" } : EMPTY); }, [open, initial]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    await onSave(form).finally(() => setBusy(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#0F1117] border-[#262B3D] sm:max-w-lg" data-testid="credential-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{initial ? "Editar credencial" : "Nova credencial"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-[1fr_160px] gap-4">
            <div className="space-y-2">
              <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">Nome</Label>
              <Input data-testid="credential-label-input" value={form.label} onChange={(e) => set("label")(e.target.value)} placeholder="Ex: Token de produção" required maxLength={60} className="bg-[#08090D]" />
            </div>
            <div className="space-y-2">
              <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">Tipo</Label>
              <Select value={form.kind} onValueChange={set("kind")}>
                <SelectTrigger data-testid="credential-kind-select" className="bg-[#08090D]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#161922] border-[#262B3D]">
                  {KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">Valor</Label>
            <Input data-testid="credential-value-input" value={form.value} onChange={(e) => set("value")(e.target.value)} required={!initial} autoComplete="off"
              placeholder={initial ? "Deixe em branco para manter o valor atual" : "Cole aqui o valor"} className="bg-[#08090D] font-mono" />
            {initial && <p className="text-xs text-[#64748B]">Por segurança, o valor atual não é exibido aqui. Preencha só se quiser trocá-lo.</p>}
          </div>
          <DialogFooter>
            <button type="button" onClick={() => onOpenChange(false)} data-testid="credential-cancel-btn" className="px-4 py-2 rounded-lg text-sm border border-[#262B3D] text-[#94A3B8] hover:text-white">Cancelar</button>
            <button type="submit" disabled={busy} data-testid="credential-save-btn" className="px-5 py-2 rounded-lg text-sm bg-[#9333EA] hover:bg-[#7E22CE] text-white font-medium disabled:opacity-60">Salvar</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
