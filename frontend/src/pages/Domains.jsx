import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, Lock, LockOpen } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg, IMAGES } from "@/lib/api";
import { DomainDialog } from "@/components/DomainDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const TAG = { PDAX: "#8B5CF6", BLING: "#EC4899", Ambos: "#06B6D4" };

const Row = ({ d, onEdit, onDelete }) => (
  <tr data-testid={`domain-row-${d.name}`} className="border-t border-[#1D212E] hover:bg-[#161922]/60 transition-colors">
    <td className="py-4 px-5">
      <p className="font-mono text-sm text-white">{d.name}</p>
      {d.notes && <p className="text-xs text-[#64748B] mt-0.5">{d.notes}</p>}
    </td>
    <td className="px-5 text-sm text-[#CBD5E1]">{d.environment}</td>
    <td className="px-5"><span className="font-mono text-[10px] tracking-widest px-2 py-1 rounded" style={{ color: TAG[d.integration], background: `${TAG[d.integration]}18` }}>{d.integration}</span></td>
    <td className="px-5">{d.ssl ? <Lock className="h-4 w-4 text-[#10B981]" /> : <LockOpen className="h-4 w-4 text-[#F59E0B]" />}</td>
    <td className="px-5">
      <span className={`inline-flex items-center gap-1.5 text-xs ${d.active ? "text-[#6EE7B7]" : "text-[#64748B]"}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${d.active ? "bg-[#10B981]" : "bg-[#475569]"}`} />{d.active ? "Ativo" : "Inativo"}
      </span>
    </td>
    <td className="px-5 text-right whitespace-nowrap">
      <button onClick={() => onEdit(d)} data-testid={`edit-domain-${d.name}`} className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1D212E]"><Pencil className="h-4 w-4" /></button>
      <button onClick={() => onDelete(d)} data-testid={`delete-domain-${d.name}`} className="p-2 rounded-lg text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#1D212E]"><Trash2 className="h-4 w-4" /></button>
    </td>
  </tr>
);

export default function Domains() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [dialog, setDialog] = useState({ open: false, item: null });
  const [toDelete, setToDelete] = useState(null);

  const load = () => api.get("/domains").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const save = async (payload) => {
    try {
      if (dialog.item) await api.put(`/domains/${dialog.item.id}`, payload);
      else await api.post("/domains", payload);
      toast.success(dialog.item ? "Domínio atualizado" : "Domínio cadastrado");
      setDialog({ open: false, item: null });
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async () => {
    try {
      await api.delete(`/domains/${toDelete.id}`);
      toast.success("Domínio removido");
      load();
    } catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };

  const filtered = items.filter((d) => d.name.includes(q.toLowerCase()));

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-[#262B3D] noise rise">
        <img src={IMAGES.city} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090D] via-[#08090D]/80 to-transparent" />
        <div className="relative p-8 lg:p-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] tracking-[0.3em] text-[#F59E0B]">REDE</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-2">Domínios</h1>
            <p className="text-[#94A3B8] mt-2" data-testid="domains-count">{items.length} domínios cadastrados</p>
          </div>
          <button onClick={() => setDialog({ open: true, item: null })} data-testid="create-domain-btn"
            className="flex items-center gap-2 rounded-xl px-5 py-3 bg-[#9333EA] hover:bg-[#7E22CE] text-white text-sm font-medium transition-colors shadow-[0_10px_40px_-12px_rgba(147,51,234,0.8)]">
            <Plus className="h-4 w-4" /> Novo domínio
          </button>
        </div>
      </section>

      <div className="panel overflow-hidden rise" style={{ animationDelay: "120ms" }}>
        <div className="p-4 border-b border-[#1D212E]">
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
            <input data-testid="domain-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar domínio..."
              className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#08090D] border border-[#262B3D] text-sm outline-none focus:border-[#A855F7]" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" data-testid="domains-table">
            <thead>
              <tr className="text-left font-mono text-[10px] tracking-[0.2em] text-[#64748B] uppercase">
                <th className="py-3 px-5 font-normal">Domínio</th><th className="px-5 font-normal">Ambiente</th><th className="px-5 font-normal">Integração</th>
                <th className="px-5 font-normal">SSL</th><th className="px-5 font-normal">Status</th><th className="px-5" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => <Row key={d.id} d={d} onEdit={(item) => setDialog({ open: true, item })} onDelete={setToDelete} />)}
            </tbody>
          </table>
          {filtered.length === 0 && <p data-testid="domains-empty" className="p-10 text-center text-sm text-[#64748B]">Nenhum domínio encontrado.</p>}
        </div>
      </div>

      <DomainDialog open={dialog.open} initial={dialog.item} onOpenChange={(open) => setDialog((s) => ({ ...s, open }))} onSave={save} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="bg-[#0F1117] border-[#262B3D]" data-testid="delete-confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Remover domínio?</AlertDialogTitle>
            <AlertDialogDescription><span className="font-mono text-white">{toDelete?.name}</span> será removido permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="delete-cancel-btn">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={remove} data-testid="delete-confirm-btn" className="bg-[#EF4444] hover:bg-[#DC2626] text-white">Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
