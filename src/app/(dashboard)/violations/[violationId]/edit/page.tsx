import Link from "next/link";
import { notFound } from "next/navigation";

import { requireActiveRole } from "@/modules/auth/services/authorization";
import { ViolationForm } from "@/modules/violations/components/violation-form";
import { getViolationById } from "@/modules/violations/queries/violations";
import { isViolationId } from "@/modules/violations/schemas/violation-input";

export default async function EditViolationPage({ params }: { params: Promise<{ violationId: string }> }) {
  await requireActiveRole("administrator");
  const { violationId } = await params;
  if (!isViolationId(violationId)) notFound();

  const result = await getViolationById(violationId);
  if (result.state === "error") {
    return (
      <div className="mx-auto max-w-3xl space-y-6 pb-10">
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/violations">← Violation management</Link>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="alert">{result.message}</p>
      </div>
    );
  }
  if (!result.data) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/violations">← Violation management</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Administration</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Edit violation category</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Update the current category configuration. Database audit metadata is maintained automatically.</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <ViolationForm violation={result.data} />
      </section>
    </div>
  );
}
