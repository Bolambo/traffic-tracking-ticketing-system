import Link from "next/link";

import { requireActiveRole } from "@/modules/auth/services/authorization";
import { RoadDirectory } from "@/modules/roads/components/road-directory";
import { getRoadDirectory } from "@/modules/roads/queries/road-management";

export default async function RoadsPage() {
  await requireActiveRole("administrator");
  const result = await getRoadDirectory();

  return (
    <div className="space-y-7 pb-10">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Road management</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Monitored roads</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Manage saved road details and validated coordinates. Road conditions come only from submitted officer observations.
          </p>
        </div>
        <Link className="inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800" href="/roads/new">
          Add a road
        </Link>
      </header>
      {result.state === "error" ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">
          {result.message}
        </div>
      ) : (
        <RoadDirectory roads={result.data} />
      )}
    </div>
  );
}
