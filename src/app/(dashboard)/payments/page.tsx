import Link from "next/link";

import { PaymentDirectory } from "@/modules/payments/components/payment-directory";
import { getPaymentDirectory } from "@/modules/payments/queries/payments";
import { requirePaymentReadAccess } from "@/modules/payments/services/payment-authorization";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function first(value: string | string[] | undefined): string | undefined { return Array.isArray(value) ? value[0] : value; }

export default async function PaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePaymentReadAccess();
  const params = await searchParams;
  const result = await getPaymentDirectory({ search: first(params.search), method: first(params.method), page: first(params.page) });
  return (
    <div className="space-y-7 pb-10">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Payments</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Payment history</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Recorded full payments and receipts are immutable history. Only active Administrators and Finance Officers can access payment records.</p></div>
        <Link className="inline-flex rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white" href="/payments/new">Record full payment</Link>
      </header>
      {result.state === "error" ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</div> : <PaymentDirectory data={result.data} />}
    </div>
  );
}
