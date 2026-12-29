import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AnalyticsClient } from "@/components/AnalyticsClient";

export const dynamic = "force-dynamic";

export default async function AnalitikPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <AnalyticsClient user={user} />;
}
