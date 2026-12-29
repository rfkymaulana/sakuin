import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { TransactionsClient } from "@/components/TransactionsClient";

export const dynamic = "force-dynamic";

export default async function TransaksiPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <TransactionsClient user={user} />;
}
