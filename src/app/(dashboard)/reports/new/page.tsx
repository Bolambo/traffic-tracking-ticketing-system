import { requireActiveRole } from "@/modules/auth/services/authorization";
import { TrafficReportForm } from "@/modules/roads/components/traffic-report-form";
import { getActiveRoadOptions } from "@/modules/roads/queries/road-management";

export default async function NewTrafficReportPage() {
  await requireActiveRole("traffic_officer");
  const roads = await getActiveRoadOptions();

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <header className="border-b border-slate-200 pb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">Traffic monitoring</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Submit an observation</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Record a meaningful change you observed on an active monitored road. Current conditions use the latest submitted report for each road.
        </p>
      </header>
      {roads.state === "error" ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="alert">
          {roads.message}
        </p>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <TrafficReportForm roads={roads.data} />
        </section>
      )}
    </div>
  );
}
