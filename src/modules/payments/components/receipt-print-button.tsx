"use client";

export function ReceiptPrintButton() {
  return <button className="print-hidden rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800" onClick={() => window.print()} type="button">Print receipt</button>;
}
