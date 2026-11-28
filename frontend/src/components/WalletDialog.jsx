import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NETWORKS } from "@/lib/projects";

const EMPTY = { label: "", network: "Outro", address: "" };

export const WalletDialog = ({ open, onOpenChange, initial, onSave }) => {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setForm(initial ? { label: initial.label, network: initial.network, address: initial.address } : EMPTY);
  }, [open, initial]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    await onSave(form).finally(() => setBusy(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#0F1117] border-[#262B3D] sm:max-w-lg" data-testid="wallet-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{initial ? "Editar carteira" : "Nova carteira"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-[1fr_160px] gap-4">
            <div className="space-y-2">
              <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">Nome</Label>
              <Input data-testid="wallet-label-input" value={form.label} onChange={(e) => set("label")(e.target.value)} placeholder="Ex: Carteira principal" required maxLength={60} className="bg-[#08090D]" />
            </div>
            <div className="space-y-2">
              <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">Rede</Label>
              <Select value={form.network} onValueChange={set("network")}>
                <SelectTrigger data-testid="wallet-network-select" className="bg-[#08090D]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#161922] border-[#262B3D]">
                  {NETWORKS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">Endereço</Label>
            <Input data-testid="wallet-address-input" value={form.address} onChange={(e) => set("address")(e.target.value)} required autoComplete="off"
              placeholder="Cole aqui o endereço da carteira" maxLength={200} className="bg-[#08090D] font-mono" />
          </div>
          <DialogFooter>
            <button type="button" onClick={() => onOpenChange(false)} data-testid="wallet-cancel-btn" className="px-4 py-2 rounded-lg text-sm border border-[#262B3D] text-[#94A3B8] hover:text-white">Cancelar</button>
            <button type="submit" disabled={busy} data-testid="wallet-save-btn" className="px-5 py-2 rounded-lg text-sm bg-[#9333EA] hover:bg-[#7E22CE] text-white font-medium disabled:opacity-60">Salvar</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
