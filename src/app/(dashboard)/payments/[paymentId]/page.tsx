import Link from "next/link";
import { notFound } from "next/navigation";

import { PaymentDetail } from "@/modules/payments/components/payment-detail";
import { getPaymentById } from "@/modules/payments/queries/payments";
import { requirePaymentReadAccess } from "@/modules/payments/services/payment-authorization";
import { isPaymentId } from "@/modules/payments/schemas/payment-input";

export default async function PaymentDetailsPage({ params }: { params: Promise<{ paymentId: string }> }) {
  await requirePaymentReadAccess();
  const { paymentId } = await params;
  if (!isPaymentId(paymentId)) notFound();
  const result = await getPaymentById(paymentId);
  if (result.state === "error") return <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950" role="alert">{result.message}</p>;
  if (!result.data) notFound();
  return <div className="mx-auto max-w-4xl space-y-5 pb-10"><Link className="text-sm font-medium text-teal-800 hover:underline" href="/payments">← Payment history</Link><PaymentDetail payment={result.data} /></div>;
}
