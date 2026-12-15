import Link from "next/link";

import { requireVehicleOffenderRegistryAccess } from "@/modules/auth/services/registry-authorization";
import { OffenderForm } from "@/modules/offenders/components/offender-form";

export default async function NewOffenderPage() {
  await requireVehicleOffenderRegistryAccess("create");

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/offenders">← Offender registry</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Offender registry</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Register an offender</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Full name is required. All additional personal details are optional.</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><OffenderForm /></section>
    </div>
  );
}
