import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { COLORS, PANEL_IMAGES, resolveImage } from "@/lib/projects";

const EMPTY = { name: "", tagline: "", description: "", color: "#8B5CF6", image: "eye", status: "Ativo", template: "operador", member_ids: [] };

const TEMPLATES = [
  { key: "operador", label: "Operador", desc: "Tracking de visitantes, captura de e-mail/senha, comandos remotos" },
  { key: "concurso", label: "Concurso", desc: "Inscrições, funil de conversão PIX, documentos" },
  { key: "faturas", label: "Faturas", desc: "Gestão de faturas e cobranças (em breve)" },
];

const Field = ({ label, children }) => (
  <div className="space-y-2">
    <Label className="font-mono text-[10px] tracking-widest text-[#94A3B8] uppercase">{label}</Label>
    {children}
  </div>
);

export const ProjectDialog = ({ open, onOpenChange, initial, onSave }) => {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [operators, setOperators] = useState([]);
  const isPanelImage = PANEL_IMAGES.some((i) => i.key === form.image);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? { ...EMPTY, ...initial } : EMPTY);
    api.get("/users").then((r) => setOperators(r.data.filter((u) => u.role === "operador")));
  }, [open, initial]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleMember = (id) => setForm((f) => ({ ...f, member_ids: f.member_ids.includes(id) ? f.member_ids.filter((x) => x !== id) : [...f.member_ids, id] }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { name, tagline, description, color, image, status, template, member_ids } = form;
    await onSave({ name, tagline, description, color, image, status, template, member_ids }).finally(() => setBusy(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#0F1117] border-[#262B3D] sm:max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="project-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{initial ? "Editar projeto" : "Novo projeto"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nome">
              <Input data-testid="project-name-input" value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder="Ex: Projeto 3" required minLength={2} maxLength={40} className="bg-[#08090D]" />
            </Field>
            <Field label="Modelo">
              <Select value={form.template} onValueChange={set("template")} disabled={!!initial}>
                <SelectTrigger data-testid="project-template-select" className="bg-[#08090D]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#161922] border-[#262B3D]">
                  {TEMPLATES.map((t) => <SelectItem key={t.key} value={t.key}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          {form.template && (
            <div className="text-xs text-[#64748B] bg-[#08090D] rounded-lg px-3 py-2 border border-[#1E2330]">
              {TEMPLATES.find(t => t.key === form.template)?.desc}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Status">
              <Select value={form.status} onValueChange={set("status")}>
                <SelectTrigger data-testid="project-status-select" className="bg-[#08090D]"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-[#161922] border-[#262B3D]">
                  {["Ativo", "Em desenvolvimento", "Pausado"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Descrição curta">
            <Input data-testid="project-tagline-input" value={form.tagline} onChange={(e) => set("tagline")(e.target.value)} placeholder="Ex: Exchange · ordens e tokens" maxLength={80} className="bg-[#08090D]" />
          </Field>
          <Field label="Sobre o projeto">
            <Textarea data-testid="project-description-input" value={form.description} onChange={(e) => set("description")(e.target.value)} placeholder="Para que serve, quem usa, observações..." maxLength={2000} rows={3} className="bg-[#08090D]" />
          </Field>

          <Field label="Cor do projeto">
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((c) => (
                <button type="button" key={c} onClick={() => set("color")(c)} data-testid={`project-color-${c.slice(1)}`}
                  className="h-8 w-8 rounded-lg grid place-items-center ring-offset-2 ring-offset-[#0F1117] transition"
                  style={{ background: c, boxShadow: form.color === c ? `0 0 0 2px #0F1117, 0 0 0 4px ${c}` : "none" }}>
                  {form.color === c && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
              <input type="color" value={form.color} onChange={(e) => set("color")(e.target.value.toUpperCase())} data-testid="project-color-custom" className="h-8 w-10 rounded-lg bg-transparent border border-[#262B3D] cursor-pointer" title="Outra cor" />
            </div>
          </Field>

          <Field label="Imagem de capa">
            <div className="grid grid-cols-4 gap-2">
              {PANEL_IMAGES.map((img) => (
                <button type="button" key={img.key} onClick={() => set("image")(img.key)} data-testid={`project-image-${img.key}`}
                  className={`relative h-16 rounded-lg overflow-hidden border-2 transition ${form.image === img.key ? "border-[#A855F7]" : "border-transparent opacity-60 hover:opacity-100"}`}>
                  <img src={resolveImage(img.key)} alt={img.label} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
            <Input data-testid="project-image-url-input" value={isPanelImage ? "" : form.image} onChange={(e) => set("image")(e.target.value || "eye")}
              placeholder="ou cole o link de uma imagem (https://...)" className="bg-[#08090D] font-mono text-xs mt-2" />
          </Field>

          <Field label="Operadores com acesso">
            <div className="grid sm:grid-cols-2 gap-2" data-testid="project-members">
              {operators.map((u) => (
                <label key={u.id} className="flex items-center gap-3 rounded-lg border border-[#262B3D] bg-[#08090D] px-3 py-2.5 text-sm cursor-pointer hover:border-[#475569]">
                  <Checkbox data-testid={`project-member-${u.username}`} checked={form.member_ids.includes(u.id)} onCheckedChange={() => toggleMember(u.id)} />
                  <span className="text-white">{u.name}</span><span className="font-mono text-xs text-[#64748B]">@{u.username}</span>
                </label>
              ))}
              {operators.length === 0 && <p className="text-xs text-[#64748B]">Nenhum operador cadastrado.</p>}
            </div>
            <p className="text-xs text-[#64748B]">O master sempre tem acesso a todos os projetos.</p>
          </Field>

          <DialogFooter>
            <button type="button" onClick={() => onOpenChange(false)} data-testid="project-cancel-btn" className="px-4 py-2 rounded-lg text-sm border border-[#262B3D] text-[#94A3B8] hover:text-white">Cancelar</button>
            <button type="submit" disabled={busy} data-testid="project-save-btn" className="px-5 py-2 rounded-lg text-sm bg-[#9333EA] hover:bg-[#7E22CE] text-white font-medium disabled:opacity-60">Salvar</button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
