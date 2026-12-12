import { logoutAction } from "../actions/login";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50" type="submit">
        Sign out
      </button>
    </form>
  );
}
