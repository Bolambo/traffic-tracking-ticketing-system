const foundationChoices = [
  { label: "Application", value: "Next.js App Router" },
  { label: "Language", value: "TypeScript" },
  { label: "Styling", value: "Tailwind CSS" },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-10 sm:px-10 sm:py-16">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-950 text-sm font-bold text-white">TT</div>
          <p className="font-semibold tracking-tight text-slate-900">Traffic Tracking and Ticketing</p>
        </div>
        <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">Phase 1 foundation</span>
      </header>

      <section className="flex flex-1 flex-col justify-center py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-800">Project setup</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">The application foundation is ready.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
          This starter confirms the project runs with its approved framework, language, and styling tools. Supabase credentials are not required to view this page.
        </p>

        <dl className="mt-10 grid gap-4 sm:grid-cols-3">
          {foundationChoices.map(({ label, value }) => (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={label}>
              <dt className="text-sm font-medium text-slate-500">{label}</dt>
              <dd className="mt-2 font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-8 max-w-2xl border-l-2 border-blue-700 pl-4 text-sm leading-6 text-slate-600">
          Environment variable names and placeholder values are documented in
          <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">.env.example</code>.
          No database connection or later-phase feature is configured here.
        </p>
      </section>

      <footer className="border-t border-slate-200 pt-5 text-sm text-slate-500">Traffic Tracking and Ticketing Implementation System</footer>
    </main>
  );
}
