import { requireActiveRole } from "@/modules/auth/services/authorization";
import { TrafficValidityForm } from "@/modules/traffic-settings/components/traffic-validity-form";
import { getTrafficSettings } from "@/modules/traffic-settings/queries/traffic-settings";

export default async function TrafficSettingsPage() {
  await requireActiveRole("administrator");
  const settings = await getTrafficSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-7 pb-10">
      <header className="border-b border-slate-200 pb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-teal-800">System settings</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Traffic validity</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Set how long newly submitted traffic observations remain current. Freshness is evaluated by the database.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        {settings.state === "error" ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="alert">
            {settings.message}
          </p>
        ) : (
          <>
            <p className="mb-5 text-sm text-slate-700">
              Current default: <strong>{settings.defaultValidityMinutes} minutes</strong>
            </p>
            <TrafficValidityForm currentMinutes={settings.defaultValidityMinutes} />
          </>
        )}
      </section>
    </div>
  );
}
