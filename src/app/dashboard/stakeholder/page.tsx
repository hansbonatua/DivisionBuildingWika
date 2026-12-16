import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { PERMISSIONS, hasPermission } from "@/lib/auth/permissions";
import { canViewStakeholder } from "@/lib/stakeholder/access";
import StakeholderTable from "@/components/dashboard/stakeholder/StakeholderTable";

export default async function StakeholderPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!canViewStakeholder(user.role)) {
    redirect("/dashboard");
  }
  const canManage = hasPermission(user.role, PERMISSIONS.STAKEHOLDER_MANAGE);
  return <StakeholderTable canManage={canManage} />;
}
