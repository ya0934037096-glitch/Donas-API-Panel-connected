import { Pencil, Trash2, Lock, LockOpen } from "lucide-react";

export const DomainTable = ({ items, projects, onEdit, onDelete, showProjects = true }) => {
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  return (
    <div className="overflow-x-auto">
      <table className="w-full" data-testid="domains-table">
        <thead>
          <tr className="text-left font-mono text-[10px] tracking-[0.2em] text-[#64748B] uppercase">
            <th className="py-3 px-5 font-normal">Domínio</th><th className="px-5 font-normal">Ambiente</th>
            {showProjects && <th className="px-5 font-normal">Projetos</th>}
            <th className="px-5 font-normal">SSL</th><th className="px-5 font-normal">Status</th><th className="px-5" />
          </tr>
        </thead>
        <tbody>
          {items.map((d) => (
            <tr key={d.id} data-testid={`domain-row-${d.name}`} className="border-t border-[#1D212E] hover:bg-[#161922]/60 transition-colors">
              <td className="py-4 px-5">
                <p className="font-mono text-sm text-white">{d.name}</p>
                {d.notes && <p className="text-xs text-[#64748B] mt-0.5">{d.notes}</p>}
              </td>
              <td className="px-5 text-sm text-[#CBD5E1] whitespace-nowrap">{d.environment}</td>
              {showProjects && (
                <td className="px-5">
                  <div className="flex flex-wrap gap-1.5">
                    {d.project_ids.filter((id) => byId[id]).map((id) => (
                      <span key={id} className="font-mono text-[10px] tracking-widest px-2 py-1 rounded" style={{ color: byId[id].color, background: `${byId[id].color}18` }}>{byId[id].name}</span>
                    ))}
                    {d.project_ids.filter((id) => byId[id]).length === 0 && <span className="text-xs text-[#475569]">Sem projeto</span>}
                  </div>
                </td>
              )}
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
          ))}
        </tbody>
      </table>
      {items.length === 0 && <p data-testid="domains-empty" className="p-10 text-center text-sm text-[#64748B]">Nenhum domínio encontrado.</p>}
    </div>
  );
};
