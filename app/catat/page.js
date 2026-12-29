import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { QuickEntryClient } from "@/components/QuickEntryClient";

export const dynamic = "force-dynamic";

export default async function CatatPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <QuickEntryClient user={user} />;
}
