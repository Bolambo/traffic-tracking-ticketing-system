import Link from "next/link";

import { requireActiveRole } from "@/modules/auth/services/authorization";
import { ViolationDirectory } from "@/modules/violations/components/violation-directory";
import { getViolationDirectory } from "@/modules/violations/queries/violations";

type SearchParams = Promise<{ name?: string | string[]; page?: string | string[] }>;

export default async function ViolationsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireActiveRole("administrator");
  const params = await searchParams;
  const name = Array.isArray(params.name) ? params.name[0] : params.name;
  const page = Array.isArray(params.page) ? params.page[0] : params.page;
  const result = await getViolationDirectory({ name, page });

  return (
    <div className="space-y-7 pb-10">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Administration</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Violation management</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Manage the violation categories and NGN fine amounts used by the system. No categories or amounts are seeded.
          </p>
        </div>
        <Link className="inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800" href="/violations/new">
          Add violation category
        </Link>
      </header>

      {result.state === "error" ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">
          <p className="font-semibold">Violation categories unavailable</p>
          <p className="mt-1">{result.message}</p>
        </div>
      ) : <ViolationDirectory data={result.data} />}
    </div>
  );
}
