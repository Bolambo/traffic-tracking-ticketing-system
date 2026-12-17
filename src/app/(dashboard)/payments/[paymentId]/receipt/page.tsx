import Link from "next/link";
import { notFound } from "next/navigation";

import { ReceiptDocument } from "@/modules/payments/components/receipt-document";
import { ReceiptPrintButton } from "@/modules/payments/components/receipt-print-button";
import { getPaymentById } from "@/modules/payments/queries/payments";
import { requirePaymentReadAccess } from "@/modules/payments/services/payment-authorization";
import { isPaymentId } from "@/modules/payments/schemas/payment-input";

export default async function ReceiptPage({ params }: { params: Promise<{ paymentId: string }> }) {
  await requirePaymentReadAccess();
  const { paymentId } = await params;
  if (!isPaymentId(paymentId)) notFound();
  const result = await getPaymentById(paymentId);
  if (result.state === "error") return <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950" role="alert">{result.message}</p>;
  if (!result.data) notFound();
  return <div className="space-y-4 pb-10"><div className="print-hidden mx-auto flex max-w-3xl justify-between"><Link className="text-sm font-medium text-teal-800 hover:underline" href={`/payments/${paymentId}`}>← Payment details</Link><ReceiptPrintButton /></div><ReceiptDocument payment={result.data} /></div>;
}
