"use client";

import { useActionState } from "react";

import {
  createManagedUserAction,
  updateManagedUserAction,
} from "../actions/user-management";
import type { ActionState, AppRole, Profile } from "../types/auth";

const initialState: ActionState = {};
const roleLabels: Record<AppRole, string> = {
  administrator: "Administrator",
  traffic_officer: "Traffic Officer",
  finance_officer: "Finance Officer",
};

function FormMessage({ state }: { state: ActionState }) {
  if (state.error) {
    return <p className="mt-3 text-sm text-red-800" role="alert">{state.error}</p>;
  }

  if (state.success) {
    return <p className="mt-3 text-sm text-emerald-800" role="status">{state.success}</p>;
  }

  return null;
}

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createManagedUserAction, initialState);

  return (
    <form action={action} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-2">
      <div className="md:col-span-2">
        <h2 className="text-lg font-semibold text-slate-950">Invite an account</h2>
        <p className="mt-1 text-sm text-slate-600">Supabase sends an invitation email. New accounts are inactive unless explicitly activated here.</p>
      </div>
      <label className="text-sm font-medium text-slate-700">
        Full name
        <input className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" maxLength={120} minLength={2} name="fullName" required />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Email address
        <input autoComplete="email" className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" maxLength={254} name="email" required type="email" />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Phone (optional)
        <input autoComplete="tel" className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" maxLength={40} name="phone" />
      </label>
      <label className="text-sm font-medium text-slate-700">
        Role
        <select className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal" defaultValue="traffic_officer" name="role">
          {Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
        <input name="isActive" type="checkbox" value="true" />
        Activate this account after sending the invitation
      </label>
      <div className="md:col-span-2">
        <button className="rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={pending} type="submit">
          {pending ? "Sending invitation…" : "Send invitation"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

function ProfileRowActions({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updateManagedUserAction, initialState);

  return (
    <form action={action} className="min-w-64 space-y-2">
      <input name="userId" type="hidden" value={profile.id} />
      <label className="sr-only" htmlFor={`role-${profile.id}`}>Role for {profile.full_name}</label>
      <select className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm" defaultValue={profile.role} id={`role-${profile.id}`} name="role">
        {Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
      </select>
      <label className="sr-only" htmlFor={`active-${profile.id}`}>Activation for {profile.full_name}</label>
      <select className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm" defaultValue={String(profile.is_active)} id={`active-${profile.id}`} name="isActive">
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </select>
      <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Saving…" : "Save access"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

export function UserManagement({ profiles }: { profiles: Profile[] }) {
  return (
    <div className="space-y-8">
      <CreateUserForm />
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-950">Accounts</h2>
          <p className="mt-1 text-sm text-slate-600">Role and active status are read from protected profile records.</p>
        </div>
        {profiles.length === 0 ? (
          <p className="px-5 py-8 text-sm text-slate-600">No account profiles are available.</p>
        ) : (
          <div aria-label="Scrollable user account table" className="overflow-x-auto" role="region" tabIndex={0}>
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3">Name and email</th><th className="px-5 py-3">Current access</th><th className="px-5 py-3">Update access</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profiles.map((profile) => (
                  <tr key={profile.id}>
                    <td className="px-5 py-4 align-top">
                      <p className="font-medium text-slate-900">{profile.full_name}</p>
                      <p className="mt-1 text-slate-600">{profile.email}</p>
                      {profile.phone ? <p className="mt-1 text-slate-500">{profile.phone}</p> : null}
                    </td>
                    <td className="px-5 py-4 align-top text-slate-700">
                      <p>{roleLabels[profile.role]}</p>
                      <p className={profile.is_active ? "mt-1 text-emerald-800" : "mt-1 text-amber-800"}>
                        {profile.is_active ? "Active" : "Inactive"}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top"><ProfileRowActions profile={profile} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
