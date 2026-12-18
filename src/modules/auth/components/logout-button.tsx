import { logoutAction } from "../actions/login";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button className="header-logout-button" type="submit">
        Sign out
      </button>
    </form>
  );
}
