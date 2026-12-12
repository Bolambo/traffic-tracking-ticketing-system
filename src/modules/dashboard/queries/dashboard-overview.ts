import type { DashboardOverview } from "../types/dashboard";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type DashboardAvailability =
  | { state: "unavailable"; message: string }
  | { state: "error"; message: string };

function unavailable(message: string): DashboardAvailability {
  return { state: "unavailable", message };
}

function errorResult(message: string): DashboardAvailability {
  return { state: "error", message };
}

function createDashboardOverview(
  resultFor: (message: string) => DashboardAvailability,
  statusMessage: string,
): DashboardOverview {
  const roadData = resultFor("Road and traffic-report data is not available yet.");
  const incidentData = resultFor("Incident data is not available yet.");
  const ticketData = resultFor("Ticket and payment data is not available yet.");

  return {
    metrics: {
      monitoredRoads: roadData,
      freeFlowingRoads: roadData,
      moderateRoads: roadData,
      heavyRoads: roadData,
      blockedRoads: roadData,
      expiredOrUnknownRoads: roadData,
      activeIncidents: incidentData,
      totalTickets: ticketData,
      paidTickets: ticketData,
      unpaidTickets: ticketData,
      finesCollected: resultFor("Payment records are not available yet."),
    },
    latestTrafficReport: resultFor("Traffic reports are not available yet."),
    lastDataUpdate: resultFor("No traffic data source is available yet."),
    roadConditions: resultFor("Road and traffic-report data is not available yet."),
    activeIncidentSummary: resultFor("Incident data is not available yet."),
    recentTickets: resultFor("Ticket records are not available yet."),
    recentPayments: resultFor("Payment records are not available yet."),
    recentActivity: resultFor(statusMessage),
  };
}

export async function getDashboardOverview(): Promise<DashboardOverview> {
  // The current schema contains profiles only. Verify the existing RLS-scoped
  // database path, but never query relations that belong to later phases.
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("profiles").select("id").limit(1);

    if (error) {
      return createDashboardOverview(
        (message) => errorResult(`Dashboard data could not be loaded. ${message}`),
        "Dashboard data could not be loaded. Refresh and try again.",
      );
    }
  } catch {
    return createDashboardOverview(
      (message) => errorResult(`Dashboard data could not be loaded. ${message}`),
      "Dashboard data could not be loaded. Refresh and try again.",
    );
  }

  // Operational records are unavailable because their approved tables arrive
  // in later phases. This state is distinct from an available count of zero.
  return createDashboardOverview(
    (message) => unavailable(message),
    "Operational activity records are not available yet.",
  );
}
