import Link from "next/link";

import { requireVehicleOffenderRegistryAccess } from "@/modules/auth/services/registry-authorization";
import { VehicleForm } from "@/modules/vehicles/components/vehicle-form";
import { getOffenderOptions } from "@/modules/vehicles/queries/vehicles";

export default async function NewVehiclePage() {
  await requireVehicleOffenderRegistryAccess("create");
  const options = await getOffenderOptions();

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/vehicles">← Vehicle registry</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Vehicle registry</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Register a vehicle</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Registration number and vehicle type are required. An offender association is optional.</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <VehicleForm offenders={options.state === "available" ? options.data : []} associationError={options.state === "error" ? options.message : undefined} />
      </section>
    </div>
  );
}
