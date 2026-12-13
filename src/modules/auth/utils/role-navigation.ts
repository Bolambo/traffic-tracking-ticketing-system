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
  { href: "/roads", label: "Road management" },
  { href: "/users", label: "User management" },
];

const trafficOfficerNavigation: readonly RoleNavigationItem[] = [
  ...dashboardNavigation,
  { href: "/reports/new", label: "Submit traffic report" },
];

export function getRoleNavigation(role: AppRole): readonly RoleNavigationItem[] {
  if (role === "administrator") {
    return administratorNavigation;
  }

  if (role === "traffic_officer") {
    return trafficOfficerNavigation;
  }

  return dashboardNavigation;
}
