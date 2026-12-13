import { createElement } from "react";

export function TrafficReportNote({
  description,
  className = "mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700",
}: {
  description: string | null;
  className?: string;
}) {
  const note = description?.trim();
  if (!note) return null;

  return createElement(
    "p",
    { className, "aria-label": "Traffic observation note" },
    createElement("span", { className: "font-medium text-slate-800" }, "Observation note: "),
    note,
  );
}
