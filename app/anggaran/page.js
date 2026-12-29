import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { BudgetsClient } from "@/components/BudgetsClient";

export const dynamic = "force-dynamic";

export default async function AnggaranPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <BudgetsClient user={user} />;
}
