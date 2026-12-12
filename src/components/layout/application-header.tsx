import type { Profile } from "@/modules/auth/types/auth";
import { LogoutButton } from "@/modules/auth/components/logout-button";

export function ApplicationHeader({ profile }: { profile: Profile }) {
  return (
    <header className="border-b border-slate-800 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-400 font-bold text-slate-950">
            TT
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold sm:text-base">Traffic Tracking and Ticketing</p>
            <p className="mt-0.5 text-xs text-slate-300">Enugu operations workspace</p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <div className="hidden text-right sm:block">
            <p className="max-w-48 truncate text-sm font-medium">{profile.full_name}</p>
            <p className="mt-0.5 text-xs capitalize text-slate-300">{profile.role.replaceAll("_", " ")}</p>
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
