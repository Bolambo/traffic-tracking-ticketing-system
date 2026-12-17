"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { searchTicketOptionsAction, type TicketLookupKind, type TicketLookupOption } from "../actions/ticket-lookups";

const inputClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100";

export function TicketLookupField({
  kind,
  label,
  selected,
  onSelect,
  createHref,
}: {
  kind: TicketLookupKind;
  label: string;
  selected: TicketLookupOption | null;
  onSelect: (option: TicketLookupOption | null) => void;
  createHref?: string;
}) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<TicketLookupOption[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      const result = await searchTicketOptionsAction(kind, query);
      if (cancelled) return;
      setOptions(result.options);
      setError(result.error ?? "");
      setLoading(false);
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [kind, query]);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-800">
        {label} <span aria-hidden="true" className="text-red-700">*</span>
        {selected ? (
          <div className="mt-2 flex items-start justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3">
            <div className="min-w-0">
              <p className="font-semibold text-slate-950">{selected.label}</p>
              {selected.detail ? <p className="mt-1 text-xs text-slate-600">{selected.detail}</p> : null}
            </div>
            <button className="shrink-0 text-xs font-semibold text-teal-900 underline" onClick={() => onSelect(null)} type="button">Change</button>
          </div>
        ) : (
          <input
            autoComplete="off"
            className={inputClass}
            maxLength={120}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder={`Search ${label.toLowerCase()}`}
            type="search"
            value={query}
          />
        )}
      </label>

      {!selected ? (
        <>
          {loading ? <p className="text-xs text-slate-500" role="status">Searching…</p> : null}
          {error ? <p className="text-xs text-amber-800" role="status">{error}</p> : null}
          {!loading && !error && options.length === 0 && query.length > 0 ? <p className="text-xs text-slate-500">No matching record found.</p> : null}
          {options.length > 0 ? (
            <ul aria-label={`${label} search results`} className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1">
              {options.map((option) => (
                <li key={option.id}>
                  <button
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-50 focus:bg-teal-50 focus:outline-none"
                    onClick={() => { onSelect(option); setQuery(""); setOptions([]); }}
                    type="button"
                  >
                    <span className="block text-sm font-semibold text-slate-900">{option.label}</span>
                    {option.detail ? <span className="mt-0.5 block text-xs text-slate-600">{option.detail}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {createHref ? (
            <p className="text-xs text-slate-600">
              Record not found? <Link className="font-semibold text-teal-800 underline" href={createHref} target="_blank">Register a new record</Link>, then search here again.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
