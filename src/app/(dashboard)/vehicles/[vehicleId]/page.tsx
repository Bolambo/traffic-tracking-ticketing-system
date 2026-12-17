import Link from "next/link";
import { notFound } from "next/navigation";

import { formatLagosDate } from "@/lib/format-lagos-date";
import { canUseVehicleOffenderRegistry } from "@/modules/auth/utils/registry-access";
import { requireVehicleOffenderRegistryAccess } from "@/modules/auth/services/registry-authorization";
import { VehicleForm } from "@/modules/vehicles/components/vehicle-form";
import { getOffenderName, getOffenderOptions, getVehicleById } from "@/modules/vehicles/queries/vehicles";
import { getTicketDirectory } from "@/modules/tickets/queries/tickets";
import { TicketCardList } from "@/modules/tickets/components/ticket-card-list";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function VehicleDetailsPage({ params }: { params: Promise<{ vehicleId: string }> }) {
  const profile = await requireVehicleOffenderRegistryAccess("read");
  const { vehicleId } = await params;
  if (!uuidPattern.test(vehicleId)) notFound();
  const result = await getVehicleById(vehicleId);
  if (result.state === "error") return <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">{result.message}</p>;
  if (!result.data) notFound();
  const vehicle = result.data;
  const canEdit = canUseVehicleOffenderRegistry(profile, "update", vehicle.created_by);
  const [offenderResult, optionsResult] = await Promise.all([
    vehicle.offender_id ? getOffenderName(vehicle.offender_id) : Promise.resolve(null),
    canEdit ? getOffenderOptions() : Promise.resolve(null),
  ]);
  const ticketHistory = await getTicketDirectory({ vehicleId: vehicle.id, pageSize: 5 });

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div>
        <Link className="text-sm font-medium text-teal-800 hover:underline" href="/vehicles">← Vehicle registry</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Vehicle record</p>
        <h1 className="mt-2 break-words text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{vehicle.registration_number}</h1>
        <p className="mt-2 text-sm text-slate-600">{[vehicle.make, vehicle.model, vehicle.vehicle_type, vehicle.colour].filter(Boolean).join(" · ")}</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-950">Vehicle details</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registration</dt><dd className="mt-1 font-semibold tracking-wide text-slate-900">{vehicle.registration_number}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vehicle type</dt><dd className="mt-1 text-sm text-slate-900">{vehicle.vehicle_type}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Make and model</dt><dd className="mt-1 text-sm text-slate-900">{[vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Not recorded"}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Colour</dt><dd className="mt-1 text-sm text-slate-900">{vehicle.colour ?? "Not recorded"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Associated offender</dt><dd className="mt-1 text-sm text-slate-900">
            {vehicle.offender_id ? offenderResult?.state === "available" && offenderResult.data ? <Link className="font-medium text-teal-800 hover:underline" href={`/offenders/${offenderResult.data.id}`}>{offenderResult.data.full_name}</Link> : offenderResult?.state === "error" ? offenderResult.message : "Associated record unavailable" : "No associated offender"}
          </dd></div>
          {vehicle.notes ? <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Notes</dt><dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{vehicle.notes}</dd></div> : null}
        </dl>
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">The optional registry association is informational. Future ticketing will require an independently selected offender.</p>
        <p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-500">Created {formatLagosDate(vehicle.created_at)} · Last updated {formatLagosDate(vehicle.updated_at)}</p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-950">Previous ticket history</h2><Link className="text-sm font-semibold text-teal-800 hover:underline" href={`/tickets?vehicleId=${encodeURIComponent(vehicle.id)}`}>View all tickets</Link></div>
        <div className="mt-4">{ticketHistory.state === "available" ? <TicketCardList tickets={ticketHistory.data.items} emptyTitle="No tickets for this vehicle" emptyDescription="Tickets issued for this vehicle will appear here." /> : <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">{ticketHistory.message}</p>}</div>
      </section>

      {canEdit ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="mb-5 text-lg font-semibold text-slate-950">Edit vehicle</h2>
          <VehicleForm vehicle={vehicle} offenders={optionsResult?.state === "available" ? optionsResult.data : []} associationError={optionsResult?.state === "error" ? optionsResult.message : undefined} />
        </section>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">This record was created by another Traffic Officer. You can view it but only its creator or an Administrator can make changes.</p>
      )}
    </div>
  );
}
