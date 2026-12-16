export default function ViolationsLoading() {
  return (
    <section aria-busy="true" aria-live="polite" className="space-y-6 pb-10">
      <p className="sr-only">Loading violation management…</p>
      <div className="animate-pulse border-b border-slate-200 pb-6">
        <div className="h-3 w-32 rounded bg-slate-200" />
        <div className="mt-3 h-8 w-72 max-w-full rounded bg-slate-200" />
        <div className="mt-3 h-4 w-full max-w-xl rounded bg-slate-100" />
      </div>
      <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
        <div className="h-4 w-56 rounded bg-slate-200" />
        <div className="mt-4 h-10 w-full max-w-xl rounded-xl bg-slate-100" />
      </div>
      <div className="space-y-3" aria-hidden="true">
        {[0, 1, 2].map((item) => (
          <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5" key={item}>
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="mt-4 h-4 w-40 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </section>
  );
}
