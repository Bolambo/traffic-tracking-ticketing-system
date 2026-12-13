import Link from "next/link";

import { requireActiveRole } from "@/modules/auth/services/authorization";
import { RoadForm } from "@/modules/roads/components/road-form";

export default async function NewRoadPage() {
  await requireActiveRole("administrator");

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/roads">← Road management</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Road management</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Add a monitored road</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Enter coordinates verified for this specific location. No sample roads are preloaded.</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <RoadForm />
      </section>
    </div>
  );
}
