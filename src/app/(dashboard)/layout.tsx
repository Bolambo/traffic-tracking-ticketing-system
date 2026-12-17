import type { ReactNode } from "react";

import { ApplicationHeader } from "@/components/layout/application-header";
import { PrimaryNavigation } from "@/components/layout/primary-navigation";
import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { getRoleNavigation } from "@/modules/auth/utils/role-navigation";

export default async function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  const profile = await requireActiveProfile();
  const navigation = getRoleNavigation(profile.role);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="print-hidden"><ApplicationHeader profile={profile} /></div>
      <div className="app-dashboard-grid mx-auto grid max-w-screen-2xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <aside className="print-hidden h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-24">
          <div className="hidden px-3 pb-3 pt-2 lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Workspace</p>
          </div>
          <PrimaryNavigation items={navigation} />
          <div className="mt-3 hidden rounded-xl bg-slate-50 px-3 py-3 lg:block">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Current role</p>
            <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
              {profile.role.replaceAll("_", " ")}
            </p>
          </div>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
