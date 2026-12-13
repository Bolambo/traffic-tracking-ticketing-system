import { DashboardScreen } from "@/modules/dashboard/components/dashboard-screen";
import { getDashboardOverview } from "@/modules/dashboard/queries/dashboard-overview";
import { requireActiveProfile } from "@/modules/auth/services/authorization";

export default async function DashboardPage() {
  const profile = await requireActiveProfile();
  const overview = await getDashboardOverview(profile.role);

  return (
    <DashboardScreen overview={overview} />
  );
}
