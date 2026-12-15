import Link from "next/link";

import { requireVehicleOffenderRegistryAccess } from "@/modules/auth/services/registry-authorization";
import { VehicleDirectory } from "@/modules/vehicles/components/vehicle-directory";
import { getVehicleDirectory } from "@/modules/vehicles/queries/vehicles";

export default async function VehiclesPage() {
  await requireVehicleOffenderRegistryAccess("read");
  const result = await getVehicleDirectory({});

  return (
    <div className="space-y-7 pb-10">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Vehicle registry</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Vehicles</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Search and maintain vehicle records. Registration numbers are normalized and checked for duplicates by the database.</p>
        </div>
        <Link className="inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800" href="/vehicles/new">Register a vehicle</Link>
      </header>
      {result.state === "error" ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">
          <p className="font-semibold">Vehicle directory unavailable</p><p className="mt-1">{result.message}</p>
        </div>
      ) : <VehicleDirectory data={result.data} />}
    </div>
  );
}
