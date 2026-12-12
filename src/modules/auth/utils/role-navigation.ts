import type { AppRole } from "../types/auth";

export type RoleNavigationItem = {
  href: string;
  label: string;
};

const dashboardNavigation: readonly RoleNavigationItem[] = [
  { href: "/dashboard", label: "Overview" },
];

const administratorNavigation: readonly RoleNavigationItem[] = [
  ...dashboardNavigation,
  { href: "/users", label: "User management" },
];

export function getRoleNavigation(role: AppRole): readonly RoleNavigationItem[] {
  if (role === "administrator") {
    return administratorNavigation;
  }

  return dashboardNavigation;
}
