import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { WalletsClient } from "@/components/WalletsClient";

export const dynamic = "force-dynamic";

export default async function DompetPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <WalletsClient user={user} />;
}
