import { createSupabaseServerClient } from "@/lib/supabase/server";
import { UserManagement } from "@/modules/auth/components/user-management";
import { requireActiveRole } from "@/modules/auth/services/authorization";

export default async function UsersPage() {
  await requireActiveRole("administrator");
  const supabase = await createSupabaseServerClient();
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-blue-800">Administration</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">User management</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Invite approved project roles and manage account activation.</p>
      </header>
      {error ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          Account profiles could not be loaded. Check the database connection and migration status.
        </p>
      ) : (
        <UserManagement profiles={profiles ?? []} />
      )}
    </section>
  );
}
