import { fmtTime } from "@/lib/projects";

const KIND = {
  project: { c: "#A855F7", l: "PROJETO" },
  domain: { c: "#F59E0B", l: "DOMÍNIO" },
  secret: { c: "#06B6D4", l: "CREDENCIAL" },
  delete: { c: "#EF4444", l: "REMOÇÃO" },
  info: { c: "#64748B", l: "INFO" },
};

export const ActivityList = ({ items, showProject = true, testId = "activity-list" }) => {
  if (!items.length) return <p data-testid={`${testId}-empty`} className="py-8 text-center text-sm text-[#64748B]">Nenhuma atividade registrada ainda.</p>;
  return (
    <ul data-testid={testId} className="mt-2 divide-y divide-[#1D212E]">
      {items.map((a) => {
        const k = KIND[a.kind] || KIND.info;
        return (
          <li key={a.id} className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-1.5 py-3">
            <span className="font-mono text-xs text-[#64748B] sm:w-24 shrink-0">{fmtTime(a.at)}</span>
            <span className="font-mono text-[10px] tracking-widest px-2 py-0.5 rounded shrink-0" style={{ color: k.c, background: `${k.c}18` }}>{k.l}</span>
            <span className="text-sm text-[#CBD5E1] order-last sm:order-none basis-full sm:basis-auto sm:flex-1 min-w-0 break-words">{a.message}</span>
            <span className="text-xs text-[#64748B] ml-auto sm:ml-0 truncate max-w-[60%] sm:max-w-none">
              {showProject && a.project_names?.length > 0 && <span className="text-[#94A3B8]">{a.project_names.join(", ")} · </span>}
              {a.user_name}
            </span>
          </li>
        );
      })}
    </ul>
  );
};
