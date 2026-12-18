import type { ReactNode } from "react";

import { ApplicationHeader } from "@/components/layout/application-header";
import { PrimaryNavigation } from "@/components/layout/primary-navigation";
import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { getRoleNavigation } from "@/modules/auth/utils/role-navigation";

export default async function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  const profile = await requireActiveProfile();
  const navigation = getRoleNavigation(profile.role);

  return (
    <div className="app-shell min-h-screen text-slate-900">
      <ApplicationHeader navigation={navigation} profile={profile} />
      <div className="app-dashboard-grid mx-auto grid max-w-screen-2xl grid-cols-1 gap-5 px-3 py-4 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-8">
        <aside aria-label="Workspace" className="app-sidebar print-hidden lg:sticky lg:top-24">
          <p className="app-sidebar-label">Workspace</p>
          <PrimaryNavigation items={navigation} />
          <div className="app-sidebar-role">
            <p className="app-sidebar-role-label">Current role</p>
            <p className="app-sidebar-role-value">{profile.role.replaceAll("_", " ")}</p>
          </div>
        </aside>
        <main className="app-main min-w-0">{children}</main>
      </div>
    </div>
  );
}
