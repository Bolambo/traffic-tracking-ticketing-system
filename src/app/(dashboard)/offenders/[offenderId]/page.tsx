import Link from "next/link";
import { notFound } from "next/navigation";

import { formatLagosDate } from "@/lib/format-lagos-date";
import { canUseVehicleOffenderRegistry } from "@/modules/auth/utils/registry-access";
import { requireVehicleOffenderRegistryAccess } from "@/modules/auth/services/registry-authorization";
import { OffenderForm } from "@/modules/offenders/components/offender-form";
import { getOffenderById, getVehiclesForOffender } from "@/modules/offenders/queries/offenders";
import { getTicketDirectory } from "@/modules/tickets/queries/tickets";
import { TicketCardList } from "@/modules/tickets/components/ticket-card-list";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function OffenderDetailsPage({ params }: { params: Promise<{ offenderId: string }> }) {
  const profile = await requireVehicleOffenderRegistryAccess("read");
  const { offenderId } = await params;
  if (!uuidPattern.test(offenderId)) notFound();
  const [result, vehiclesResult] = await Promise.all([getOffenderById(offenderId), getVehiclesForOffender(offenderId)]);
  if (result.state === "error") return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</p>;
  if (!result.data) notFound();
  const offender = result.data;
  const canEdit = canUseVehicleOffenderRegistry(profile, "update", offender.created_by);
  const ticketHistory = await getTicketDirectory({ offenderId: offender.id, pageSize: 5 });

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/offenders">← Offender registry</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Offender record</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{offender.full_name}</h1>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-950">Offender details</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full name</dt><dd className="mt-1 text-sm text-slate-900">{offender.full_name}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Phone</dt><dd className="mt-1 text-sm text-slate-900">{offender.phone ?? "Not recorded"}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Driver’s licence number</dt><dd className="mt-1 text-sm text-slate-900">{offender.driver_license_number ?? "Not recorded"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Address</dt><dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-900">{offender.address ?? "Not recorded"}</dd></div>
          {offender.notes ? <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Notes</dt><dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{offender.notes}</dd></div> : null}
        </dl>
        <p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-500">Created {formatLagosDate(offender.created_at)} · Last updated {formatLagosDate(offender.updated_at)}</p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold text-slate-950">Associated vehicles</h2><p className="mt-1 text-sm text-slate-600">Vehicles currently linked to this offender record.</p></div>
          <Link className="text-sm font-semibold text-teal-800 hover:underline" href="/vehicles">Search vehicle registry</Link>
        </div>
        {vehiclesResult.state === "error" ? <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">{vehiclesResult.message}</p> : vehiclesResult.data.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm text-slate-600">No vehicles are associated with this offender.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {vehiclesResult.data.map((vehicle) => (
              <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={vehicle.id}>
                <div><Link className="font-semibold tracking-wide text-teal-800 hover:underline" href={`/vehicles/${vehicle.id}`}>{vehicle.registration_number}</Link><p className="mt-1 text-sm text-slate-600">{[vehicle.make, vehicle.model, vehicle.vehicle_type, vehicle.colour].filter(Boolean).join(" · ")}</p></div>
                <Link className="text-sm font-semibold text-slate-700 hover:underline" href={`/vehicles/${vehicle.id}`}>View vehicle</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-950">Previous ticket history</h2><Link className="text-sm font-semibold text-teal-800 hover:underline" href={`/tickets?offenderId=${encodeURIComponent(offender.id)}`}>View all tickets</Link></div>
        <div className="mt-4">{ticketHistory.state === "available" ? <TicketCardList tickets={ticketHistory.data.items} emptyTitle="No tickets for this offender" emptyDescription="Tickets issued to this offender will appear here." /> : <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">{ticketHistory.message}</p>}</div>
      </section>

      {canEdit ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><h2 className="mb-5 text-lg font-semibold text-slate-950">Edit offender</h2><OffenderForm offender={offender} /></section>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">This record was created by another Traffic Officer. You can view it but only its creator or an Administrator can make changes.</p>
      )}
    </div>
  );
}
