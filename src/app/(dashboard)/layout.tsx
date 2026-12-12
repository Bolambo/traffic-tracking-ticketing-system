import Link from "next/link";
import type { ReactNode } from "react";

import { LogoutButton } from "@/modules/auth/components/logout-button";
import { requireActiveProfile } from "@/modules/auth/services/authorization";
import { getRoleNavigation } from "@/modules/auth/utils/role-navigation";

export default async function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  const profile = await requireActiveProfile();
  const navigation = getRoleNavigation(profile.role);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div>
            <p className="font-semibold text-slate-950">Traffic Tracking and Ticketing</p>
            <p className="mt-1 text-xs capitalize text-slate-500">Signed in as {profile.full_name} · {profile.role.replaceAll("_", " ")}</p>
          </div>
          <LogoutButton />
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 sm:px-8 md:grid-cols-[210px_1fr]">
        <nav aria-label="Primary navigation" className="flex gap-2 overflow-x-auto md:flex-col">
          {navigation.map((item) => (
            <Link className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-white hover:text-blue-950" href={item.href} key={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
