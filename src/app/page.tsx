import { getDashboardAnalytics } from "@/lib/repository";
import { OverviewDashboard } from "@/components/dashboard/OverviewDashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getDashboardAnalytics({ range: "all" });
  return <OverviewDashboard initialData={initialData} />;
}
