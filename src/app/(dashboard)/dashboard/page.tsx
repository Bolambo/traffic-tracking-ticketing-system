import { DashboardScreen } from "@/modules/dashboard/components/dashboard-screen";
import { getDashboardOverview } from "@/modules/dashboard/queries/dashboard-overview";

export default async function DashboardPage() {
  const overview = await getDashboardOverview();

  return (
    <DashboardScreen overview={overview} />
  );
}
