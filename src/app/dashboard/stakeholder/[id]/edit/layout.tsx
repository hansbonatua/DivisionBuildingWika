import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { canManageStakeholder } from "@/lib/stakeholder/access";

export default async function EditStakeholderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!canManageStakeholder(user.role)) {
    redirect("/dashboard/stakeholder");
  }
  return <>{children}</>;
}
