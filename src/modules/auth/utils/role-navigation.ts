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
  { href: "/vehicles", label: "Vehicle registry" },
  { href: "/offenders", label: "Offender registry" },
  { href: "/users", label: "User management" },
  { href: "/violations", label: "Violation management" },
  { href: "/settings/traffic", label: "Traffic settings" },
  { href: "/incidents", label: "Incidents" },
  { href: "/tickets", label: "Tickets" },
  { href: "/payments", label: "Payments" },
  { href: "/reports", label: "Reports" },
  { href: "/audit", label: "Audit history" },
];

const trafficOfficerNavigation: readonly RoleNavigationItem[] = [
  ...dashboardNavigation,
  { href: "/reports/new", label: "Submit traffic report" },
  { href: "/vehicles", label: "Vehicle registry" },
  { href: "/offenders", label: "Offender registry" },
  { href: "/incidents", label: "Incidents" },
  { href: "/tickets", label: "Tickets" },
  { href: "/reports", label: "Reports" },
];

export function getRoleNavigation(role: AppRole): readonly RoleNavigationItem[] {
  if (role === "administrator") {
    return administratorNavigation;
  }

  if (role === "traffic_officer") {
    return trafficOfficerNavigation;
  }

  if (role === "finance_officer") {
    return [...dashboardNavigation, { href: "/tickets", label: "Tickets" }, { href: "/payments", label: "Payments" }, { href: "/reports", label: "Reports" }];
  }

  return [...dashboardNavigation, { href: "/tickets", label: "Tickets" }];
}
