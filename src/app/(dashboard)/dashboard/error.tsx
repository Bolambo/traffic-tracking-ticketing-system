"use client";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm sm:p-8" role="alert">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-red-800">Dashboard error</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-950">The dashboard could not be loaded</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">Your session remains protected. Refresh the dashboard to try again.</p>
      <button
        className="mt-5 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        onClick={reset}
        type="button"
      >
        Try again
      </button>
    </section>
  );
}
