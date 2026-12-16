import Link from "next/link";

import { requireActiveRole } from "@/modules/auth/services/authorization";
import { ViolationForm } from "@/modules/violations/components/violation-form";

export default async function NewViolationPage() {
  await requireActiveRole("administrator");

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/violations">← Violation management</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Administration</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Add a violation category</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Enter the category and the fine amount configured for this system. No default fine is supplied.</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <ViolationForm />
      </section>
    </div>
  );
}
