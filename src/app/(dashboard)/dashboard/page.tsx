import { requireActiveProfile } from "@/modules/auth/services/authorization";

export default async function AccountOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const profile = await requireActiveProfile();
  const { reason } = await searchParams;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-800">Account overview</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Welcome, {profile.full_name}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
        Your authenticated account is active. Operational dashboard content will be introduced in Phase 3.
      </p>
      {reason === "forbidden" ? (
        <p className="mt-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          Your account does not have permission to open that page.
        </p>
      ) : null}
      <dl className="mt-7 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-4">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assigned role</dt>
          <dd className="mt-2 font-medium capitalize text-slate-900">{profile.role.replaceAll("_", " ")}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Account status</dt>
          <dd className="mt-2 font-medium text-emerald-800">Active</dd>
        </div>
      </dl>
    </section>
  );
}
