import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { canManageProjectArchive } from "@/lib/project-archive/access";
import ProjectArchiveAdminPage from "@/components/dashboard/project-archive/ProjectArchiveAdminPage";

export default async function ProjectArchiveControlPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!canManageProjectArchive(user.role)) {
    redirect("/dashboard/project-archive/archive");
  }
  return (
    <ProjectArchiveAdminPage
      canManage={canManageProjectArchive(user.role)}
    />
  );
}
