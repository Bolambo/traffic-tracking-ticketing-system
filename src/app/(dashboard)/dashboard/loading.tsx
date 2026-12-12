export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading traffic dashboard" className="animate-pulse space-y-6">
      <div className="border-b border-slate-200 pb-6">
        <div className="h-3 w-32 rounded bg-slate-200" />
        <div className="mt-3 h-8 w-64 rounded bg-slate-200" />
        <div className="mt-3 h-4 max-w-xl rounded bg-slate-200" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 7 }, (_, index) => (
          <div className="h-36 rounded-2xl border border-slate-200 bg-white p-5" key={index}>
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="mt-6 h-8 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-40 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="h-80 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-80 rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
