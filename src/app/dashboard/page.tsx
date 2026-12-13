import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Dashboard } from "@/components/dashboard/dashboard";

export const instant = false;

export default async function DashboardPage() {
  if (!await getSession()) redirect("/login");
  return <Dashboard serverName={process.env.SERVER_NAME || "zomboid_world"} />;
}
