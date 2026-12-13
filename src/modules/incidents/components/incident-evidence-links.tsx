import type { IncidentEvidenceDisplay } from "../utils/incident-display";

export function IncidentEvidenceLinks({ evidence }: { evidence: readonly IncidentEvidenceDisplay[] }) {
  if (evidence.length === 0) return null;

  return (
    <section aria-label="Incident evidence" className="mt-5 border-t border-slate-200 pt-4">
      <h3 className="text-sm font-semibold text-slate-900">Evidence</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {evidence.map((item) => (
          <li key={item.label}>
            {item.url ? (
              <a className="inline-flex rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-slate-50" href={item.url} rel="noreferrer" target="_blank">
                {item.label}
              </a>
            ) : (
              <span className="inline-flex rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">{item.label} unavailable</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Access links expire after five minutes.</p>
    </section>
  );
}
